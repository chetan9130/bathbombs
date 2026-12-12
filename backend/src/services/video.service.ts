import crypto from 'crypto';
import { prisma } from '../lib/prisma';
import { config } from '../config/env';

const CONFIG_SLUG = 'system-youtube-videos-config';
const CACHE_SLUG = 'system-youtube-videos-cache';
const YT_API_BASE = 'https://www.googleapis.com/youtube/v3';

export interface YouTubeChannelInfo {
  id: string;
  title: string;
  description: string;
  customUrl?: string;
  thumbnail: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
  uploadsPlaylistId?: string;
  channelUrl: string;
}

export interface SyncedYouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  thumbnailHigh: string;
  publishedAt: string;
  duration: string;
  durationSeconds: number;
  isShort: boolean;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  tags: string[];
  embedUrl: string;
  watchUrl: string;
}

export interface YouTubeVideosConfig {
  channelId: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  maxVideos: number;
  pageTitle: string;
  pageSubtitle: string;
  featuredVideoId: string | null;
  hiddenVideoIds: string[];
  lastSyncedAt: string | null;
  lastSyncError: string | null;
}

interface YouTubeCachePayload {
  channel: YouTubeChannelInfo | null;
  videos: SyncedYouTubeVideo[];
  syncedAt: string | null;
}

const DEFAULT_CONFIG: YouTubeVideosConfig = {
  channelId: config.youtube.channelId || '',
  autoSyncEnabled: true,
  syncIntervalMinutes: 30,
  maxVideos: 60,
  pageTitle: 'Video Gallery & Reveals',
  pageSubtitle:
    'Watch our latest YouTube videos, unboxings, tours, and behind-the-scenes clips — automatically synced straight from our official channel.',
  featuredVideoId: null,
  hiddenVideoIds: [],
  lastSyncedAt: null,
  lastSyncError: null,
};

let memoryConfig: YouTubeVideosConfig | null = null;
let memoryCache: YouTubeCachePayload | null = null;
let activeSyncPromise: Promise<YouTubeCachePayload> | null = null;
let schedulerTimer: NodeJS.Timeout | null = null;

/** Parse ISO 8601 YouTube duration (e.g. PT1H2M35S, PT58S) into seconds and display string. */
export function parseIsoDuration(iso?: string): { seconds: number; formatted: string } {
  if (!iso || typeof iso !== 'string') return { seconds: 0, formatted: '0:00' };
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return { seconds: 0, formatted: '0:00' };
  const hours = parseInt(match[1] || '0', 10);
  const minutes = parseInt(match[2] || '0', 10);
  const seconds = parseInt(match[3] || '0', 10);
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;

  const pad = (n: number) => String(n).padStart(2, '0');
  const formatted =
    hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
  return { seconds: totalSeconds, formatted };
}

async function readCmsJson<T>(slug: string): Promise<T | null> {
  try {
    const row = await prisma.cms_pages.findUnique({ where: { slug } });
    if (!row?.content) return null;
    return JSON.parse(row.content) as T;
  } catch {
    return null;
  }
}

async function writeCmsJson(slug: string, title: string, data: unknown): Promise<void> {
  const now = new Date();
  const content = JSON.stringify(data);
  await prisma.cms_pages.upsert({
    where: { slug },
    update: { content, updatedAt: now, isPublished: false },
    create: {
      id: crypto.randomUUID(),
      slug,
      title,
      content,
      isPublished: false,
      createdAt: now,
      updatedAt: now,
    },
  });
}

async function getStoredConfig(): Promise<YouTubeVideosConfig> {
  if (memoryConfig) return memoryConfig;
  const saved = await readCmsJson<Partial<YouTubeVideosConfig>>(CONFIG_SLUG);
  const merged: YouTubeVideosConfig = {
    ...DEFAULT_CONFIG,
    ...(saved || {}),
    channelId: (saved?.channelId || config.youtube.channelId || '').trim(),
    hiddenVideoIds: Array.isArray(saved?.hiddenVideoIds) ? saved.hiddenVideoIds : [],
    syncIntervalMinutes: Math.max(5, Math.min(1440, Number(saved?.syncIntervalMinutes ?? 30) || 30)),
    maxVideos: Math.max(12, Math.min(150, Number(saved?.maxVideos ?? 60) || 60)),
  };
  memoryConfig = merged;
  return merged;
}

async function saveStoredConfig(next: YouTubeVideosConfig): Promise<YouTubeVideosConfig> {
  memoryConfig = next;
  await writeCmsJson(CONFIG_SLUG, 'YouTube Videos Sync Config', next);
  return next;
}

async function getStoredCache(): Promise<YouTubeCachePayload> {
  if (memoryCache) return memoryCache;
  const saved = await readCmsJson<YouTubeCachePayload>(CACHE_SLUG);
  const payload: YouTubeCachePayload = {
    channel: saved?.channel || null,
    videos: Array.isArray(saved?.videos) ? saved.videos : [],
    syncedAt: saved?.syncedAt || null,
  };
  memoryCache = payload;
  return payload;
}

async function ytFetchJson(pathAndQuery: string): Promise<any> {
  const apiKey = config.youtube.apiKey;
  if (!apiKey) {
    throw new Error('YOUTUBE_API_KEY is not configured on the server.');
  }
  const sep = pathAndQuery.includes('?') ? '&' : '?';
  const url = `${YT_API_BASE}${pathAndQuery}${sep}key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000),
  });
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = body?.error?.message || `YouTube API request failed (HTTP ${res.status})`;
    throw new Error(msg);
  }
  return body;
}

export async function syncYouTubeChannelNow(overrideChannelId?: string): Promise<YouTubeCachePayload> {
  if (activeSyncPromise) return activeSyncPromise;

  activeSyncPromise = (async () => {
    const cfg = await getStoredConfig();
    const channelId = (overrideChannelId || cfg.channelId || config.youtube.channelId || '').trim();
    if (!channelId) {
      throw new Error('YOUTUBE_CHANNEL_ID is not configured.');
    }

    try {
      // 1. Fetch channel info + uploads playlist ID
      const chData = await ytFetchJson(
        `/channels?part=snippet,contentDetails,statistics&id=${encodeURIComponent(channelId)}`
      );
      const chItem = chData?.items?.[0];
      if (!chItem) {
        throw new Error(`YouTube channel "${channelId}" was not found.`);
      }

      const uploadsPlaylistId: string | undefined = chItem?.contentDetails?.relatedPlaylists?.uploads;
      const customUrl = chItem?.snippet?.customUrl || undefined;
      const channelInfo: YouTubeChannelInfo = {
        id: chItem.id,
        title: chItem?.snippet?.title || 'Official YouTube Channel',
        description: chItem?.snippet?.description || '',
        customUrl,
        thumbnail:
          chItem?.snippet?.thumbnails?.high?.url ||
          chItem?.snippet?.thumbnails?.medium?.url ||
          chItem?.snippet?.thumbnails?.default?.url ||
          '',
        subscriberCount: Number(chItem?.statistics?.subscriberCount || 0),
        videoCount: Number(chItem?.statistics?.videoCount || 0),
        viewCount: Number(chItem?.statistics?.viewCount || 0),
        uploadsPlaylistId,
        channelUrl: customUrl
          ? `https://www.youtube.com/${customUrl.startsWith('@') ? customUrl : `@${customUrl}`}`
          : `https://www.youtube.com/channel/${chItem.id}`,
      };

      // 2. Paginate uploads playlist up to cfg.maxVideos
      const videoIds: string[] = [];
      let nextPageToken: string | undefined;
      const maxVideos = Math.max(12, Math.min(150, cfg.maxVideos || 60));

      while (uploadsPlaylistId && videoIds.length < maxVideos) {
        const remaining = maxVideos - videoIds.length;
        const pageSize = Math.min(50, remaining);
        const tokenParam = nextPageToken ? `&pageToken=${encodeURIComponent(nextPageToken)}` : '';
        const plData = await ytFetchJson(
          `/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=${pageSize}${tokenParam}`
        );
        const items: any[] = Array.isArray(plData?.items) ? plData.items : [];
        for (const item of items) {
          const vid = item?.contentDetails?.videoId;
          if (vid && !videoIds.includes(vid)) {
            videoIds.push(vid);
          }
        }
        nextPageToken = plData?.nextPageToken;
        if (!nextPageToken || items.length === 0) break;
      }

      // 3. Hydrate full video details in chunks of 50
      const videos: SyncedYouTubeVideo[] = [];
      for (let i = 0; i < videoIds.length; i += 50) {
        const chunk = videoIds.slice(i, i + 50);
        const vData = await ytFetchJson(
          `/videos?part=snippet,contentDetails,statistics&id=${encodeURIComponent(chunk.join(','))}`
        );
        const items: any[] = Array.isArray(vData?.items) ? vData.items : [];
        for (const item of items) {
          const id = String(item.id);
          const snippet = item.snippet || {};
          const stats = item.statistics || {};
          const { seconds, formatted } = parseIsoDuration(item?.contentDetails?.duration);
          const title = String(snippet.title || '').trim();
          const description = String(snippet.description || '').trim();
          const tags: string[] = Array.isArray(snippet.tags) ? snippet.tags.slice(0, 12) : [];
          const hasShortsTag =
            /#shorts\b/i.test(title) ||
            /#shorts\b/i.test(description) ||
            tags.some((t) => /^shorts$/i.test(t));
          const isShort = (seconds > 0 && seconds <= 65) || hasShortsTag;

          const thumbHigh =
            snippet?.thumbnails?.maxres?.url ||
            snippet?.thumbnails?.standard?.url ||
            snippet?.thumbnails?.high?.url ||
            snippet?.thumbnails?.medium?.url ||
            `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
          const thumbMed =
            snippet?.thumbnails?.high?.url ||
            snippet?.thumbnails?.medium?.url ||
            thumbHigh;

          videos.push({
            id,
            title,
            description,
            thumbnail: thumbMed,
            thumbnailHigh: thumbHigh,
            publishedAt: snippet.publishedAt || new Date().toISOString(),
            duration: formatted,
            durationSeconds: seconds,
            isShort,
            viewCount: Number(stats.viewCount || 0),
            likeCount: Number(stats.likeCount || 0),
            commentCount: Number(stats.commentCount || 0),
            tags,
            embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`,
            watchUrl: isShort
              ? `https://www.youtube.com/shorts/${id}`
              : `https://www.youtube.com/watch?v=${id}`,
          });
        }
      }

      const syncedAt = new Date().toISOString();
      const payload: YouTubeCachePayload = {
        channel: channelInfo,
        videos,
        syncedAt,
      };
      memoryCache = payload;
      await writeCmsJson(CACHE_SLUG, 'YouTube Videos Cache', payload);
      await saveStoredConfig({
        ...cfg,
        channelId,
        lastSyncedAt: syncedAt,
        lastSyncError: null,
      });

      console.log(`✅ YouTube videos synced: ${videos.length} videos from ${channelInfo.title} (${channelId})`);
      return payload;
    } catch (err: any) {
      const message = err?.message || 'Failed to sync YouTube channel';
      await saveStoredConfig({
        ...cfg,
        lastSyncError: message,
      }).catch(() => {});
      throw err;
    }
  })().finally(() => {
    activeSyncPromise = null;
  });

  return activeSyncPromise;
}

function isCacheStale(cfg: YouTubeVideosConfig, cache: YouTubeCachePayload): boolean {
  if (!cache.syncedAt || cache.videos.length === 0) return true;
  if (!cfg.autoSyncEnabled) return false;
  const ageMs = Date.now() - new Date(cache.syncedAt).getTime();
  return ageMs >= Math.max(5, cfg.syncIntervalMinutes) * 60_000;
}

/** Called once on server startup to ensure automatic YouTube syncing runs in the background. */
export function startYouTubeAutoSyncScheduler(): void {
  if (!config.youtube.apiKey || !config.youtube.channelId) {
    return;
  }

  // Initial startup sync if cache is empty or stale
  (async () => {
    try {
      const [cfg, cache] = await Promise.all([getStoredConfig(), getStoredCache()]);
      if (cfg.autoSyncEnabled && isCacheStale(cfg, cache)) {
        await syncYouTubeChannelNow();
      }
    } catch (err: any) {
      console.warn('⚠️ Initial YouTube auto-sync notice:', err?.message);
    }
  })();

  if (schedulerTimer) clearInterval(schedulerTimer);
  // Check every 10 minutes whether auto-sync interval has elapsed
  schedulerTimer = setInterval(async () => {
    try {
      const [cfg, cache] = await Promise.all([getStoredConfig(), getStoredCache()]);
      if (cfg.autoSyncEnabled && isCacheStale(cfg, cache)) {
        await syncYouTubeChannelNow();
      }
    } catch (err: any) {
      console.warn('⚠️ Scheduled YouTube auto-sync notice:', err?.message);
    }
  }, 10 * 60_000);
  if (typeof schedulerTimer.unref === 'function') {
    schedulerTimer.unref();
  }
}

export interface PublicVideosQuery {
  page?: number;
  limit?: number;
  type?: 'all' | 'videos' | 'shorts';
  search?: string;
  sort?: 'newest' | 'popular' | 'oldest';
}

export const videoService = {
  async getPublicVideos(query: PublicVideosQuery = {}) {
    const [cfg, storedCache] = await Promise.all([getStoredConfig(), getStoredCache()]);
    let cache = storedCache;

    // If we have never synced yet and credentials exist, sync synchronously on first request
    if (cache.videos.length === 0 && config.youtube.apiKey && (cfg.channelId || config.youtube.channelId)) {
      try {
        cache = await syncYouTubeChannelNow();
      } catch (err: any) {
        console.warn('⚠️ On-demand YouTube sync failed:', err?.message);
      }
    } else if (cfg.autoSyncEnabled && isCacheStale(cfg, cache) && config.youtube.apiKey) {
      // Non-blocking background refresh so users get instant response
      syncYouTubeChannelNow().catch((err) => {
        console.warn('⚠️ Background YouTube refresh failed:', err?.message);
      });
    }

    const hiddenSet = new Set(cfg.hiddenVideoIds || []);
    const visibleAll = cache.videos.filter((v) => !hiddenSet.has(v.id));

    const fullVideosCount = visibleAll.filter((v) => !v.isShort).length;
    const shortsCount = visibleAll.filter((v) => v.isShort).length;

    // Pick featured video: admin-pinned visible video, else newest non-short video, else newest video
    const featuredVideo =
      (cfg.featuredVideoId ? visibleAll.find((v) => v.id === cfg.featuredVideoId) : null) ||
      visibleAll.find((v) => !v.isShort) ||
      visibleAll[0] ||
      null;

    // Filter by type
    let filtered = visibleAll;
    if (query.type === 'videos') {
      filtered = filtered.filter((v) => !v.isShort);
    } else if (query.type === 'shorts') {
      filtered = filtered.filter((v) => v.isShort);
    }

    // Filter by search
    const q = (query.search || '').trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Sort
    const sort = query.sort || 'newest';
    const sorted = [...filtered].sort((a, b) => {
      if (sort === 'popular') return b.viewCount - a.viewCount;
      if (sort === 'oldest') {
        return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
      }
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });

    const limit = Math.max(1, Math.min(48, Number(query.limit) || 12));
    const total = sorted.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const page = Math.max(1, Math.min(totalPages, Number(query.page) || 1));
    const start = (page - 1) * limit;
    const items = sorted.slice(start, start + limit);

    return {
      channel: cache.channel,
      config: {
        pageTitle: cfg.pageTitle,
        pageSubtitle: cfg.pageSubtitle,
        featuredVideoId: featuredVideo?.id || null,
        lastSyncedAt: cfg.lastSyncedAt || cache.syncedAt,
        autoSyncEnabled: cfg.autoSyncEnabled,
      },
      featuredVideo,
      videos: items,
      counts: {
        all: visibleAll.length,
        videos: fullVideosCount,
        shorts: shortsCount,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  },

  async getAdminOverview() {
    const [cfg, cache] = await Promise.all([getStoredConfig(), getStoredCache()]);
    const hiddenSet = new Set(cfg.hiddenVideoIds || []);
    return {
      hasApiKey: Boolean(config.youtube.apiKey),
      isSyncing: Boolean(activeSyncPromise),
      channel: cache.channel,
      config: cfg,
      videos: cache.videos.map((v) => ({
        ...v,
        isHidden: hiddenSet.has(v.id),
        isFeatured: cfg.featuredVideoId === v.id,
      })),
    };
  },

  async updateAdminConfig(input: Partial<YouTubeVideosConfig>) {
    const current = await getStoredConfig();
    const channelChanged =
      typeof input.channelId === 'string' &&
      input.channelId.trim() &&
      input.channelId.trim() !== current.channelId;

    const next: YouTubeVideosConfig = {
      ...current,
      channelId:
        typeof input.channelId === 'string' && input.channelId.trim()
          ? input.channelId.trim()
          : current.channelId,
      autoSyncEnabled:
        typeof input.autoSyncEnabled === 'boolean' ? input.autoSyncEnabled : current.autoSyncEnabled,
      syncIntervalMinutes:
        input.syncIntervalMinutes !== undefined
          ? Math.max(5, Math.min(1440, Number(input.syncIntervalMinutes) || 30))
          : current.syncIntervalMinutes,
      maxVideos:
        input.maxVideos !== undefined
          ? Math.max(12, Math.min(150, Number(input.maxVideos) || 60))
          : current.maxVideos,
      pageTitle:
        typeof input.pageTitle === 'string' && input.pageTitle.trim()
          ? input.pageTitle.trim().slice(0, 140)
          : current.pageTitle,
      pageSubtitle:
        typeof input.pageSubtitle === 'string'
          ? input.pageSubtitle.trim().slice(0, 400)
          : current.pageSubtitle,
      featuredVideoId:
        input.featuredVideoId !== undefined ? (input.featuredVideoId || null) : current.featuredVideoId,
    };

    await saveStoredConfig(next);

    if (channelChanged && config.youtube.apiKey) {
      await syncYouTubeChannelNow(next.channelId);
    }

    return this.getAdminOverview();
  },

  async updateVideoVisibility(
    videoId: string,
    opts: { hidden?: boolean; featured?: boolean }
  ) {
    const current = await getStoredConfig();
    const hiddenSet = new Set(current.hiddenVideoIds || []);

    if (typeof opts.hidden === 'boolean') {
      if (opts.hidden) {
        hiddenSet.add(videoId);
      } else {
        hiddenSet.delete(videoId);
      }
    }

    let featuredVideoId = current.featuredVideoId;
    if (opts.featured === true) {
      featuredVideoId = videoId;
      hiddenSet.delete(videoId);
    } else if (opts.featured === false && featuredVideoId === videoId) {
      featuredVideoId = null;
    }

    await saveStoredConfig({
      ...current,
      hiddenVideoIds: Array.from(hiddenSet),
      featuredVideoId,
    });

    return this.getAdminOverview();
  },

  syncNow: syncYouTubeChannelNow,
};
