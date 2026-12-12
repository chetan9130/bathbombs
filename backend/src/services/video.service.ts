import crypto from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { config } from '../config/env';

const CONFIG_SLUG = 'system-youtube-videos-config';
const CHANNEL_SLUG = 'system-youtube-channel-info';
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
  isHidden?: boolean;
  isFeatured?: boolean;
}

export interface YouTubeVideosConfig {
  channelId: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  pageTitle: string;
  pageSubtitle: string;
  featuredVideoId: string | null;
  lastSyncedAt: string | null;
  lastFullSyncAt: string | null;
  lastSyncError: string | null;
}

export interface SyncProgressState {
  isSyncing: boolean;
  mode: 'incremental' | 'full' | null;
  pagesFetched: number;
  videosProcessed: number;
  totalChannelVideos: number;
  startedAt: string | null;
}

const DEFAULT_CONFIG: YouTubeVideosConfig = {
  channelId: config.youtube.channelId || '',
  autoSyncEnabled: true,
  syncIntervalMinutes: 30,
  pageTitle: 'Video Gallery & Reveals',
  pageSubtitle:
    'Watch our latest YouTube videos, tours, unboxings, and Shorts — automatically synced straight from our official channel.',
  featuredVideoId: null,
  lastSyncedAt: null,
  lastFullSyncAt: null,
  lastSyncError: null,
};

let memoryConfig: YouTubeVideosConfig | null = null;
let memoryChannel: YouTubeChannelInfo | null = null;
let activeSyncPromise: Promise<{ syncedCount: number; channel: YouTubeChannelInfo }> | null = null;
let schedulerTimer: NodeJS.Timeout | null = null;

const syncProgress: SyncProgressState = {
  isSyncing: false,
  mode: null,
  pagesFetched: 0,
  videosProcessed: 0,
  totalChannelVideos: 0,
  startedAt: null,
};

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

function mapDbVideoToDto(row: {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  thumbnailHigh: string;
  publishedAt: Date;
  duration: string;
  durationSeconds: number;
  isShort: boolean;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  tags: string[];
  isHidden: boolean;
  isFeatured: boolean;
}): SyncedYouTubeVideo {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    thumbnail: row.thumbnail,
    thumbnailHigh: row.thumbnailHigh,
    publishedAt: row.publishedAt.toISOString(),
    duration: row.duration,
    durationSeconds: row.durationSeconds,
    isShort: row.isShort,
    viewCount: row.viewCount,
    likeCount: row.likeCount,
    commentCount: row.commentCount,
    tags: row.tags || [],
    embedUrl: `https://www.youtube.com/embed/${row.id}?autoplay=1&rel=0`,
    watchUrl: row.isShort
      ? `https://www.youtube.com/shorts/${row.id}`
      : `https://www.youtube.com/watch?v=${row.id}`,
    isHidden: row.isHidden,
    isFeatured: row.isFeatured,
  };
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
    syncIntervalMinutes: Math.max(5, Math.min(1440, Number(saved?.syncIntervalMinutes ?? 30) || 30)),
  };
  memoryConfig = merged;
  return merged;
}

async function saveStoredConfig(next: YouTubeVideosConfig): Promise<YouTubeVideosConfig> {
  memoryConfig = next;
  await writeCmsJson(CONFIG_SLUG, 'YouTube Videos Sync Config', next);
  return next;
}

async function getStoredChannel(): Promise<YouTubeChannelInfo | null> {
  if (memoryChannel) return memoryChannel;
  const saved = await readCmsJson<YouTubeChannelInfo>(CHANNEL_SLUG);
  memoryChannel = saved;
  return saved;
}

async function saveStoredChannel(ch: YouTubeChannelInfo): Promise<void> {
  memoryChannel = ch;
  await writeCmsJson(CHANNEL_SLUG, 'YouTube Channel Info', ch);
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

interface RawVideoRow {
  id: string;
  channelId: string;
  title: string;
  description: string;
  thumbnail: string;
  thumbnailHigh: string;
  publishedAt: Date;
  duration: string;
  durationSeconds: number;
  isShort: boolean;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  tags: string[];
}

/** Single-statement batch upsert for up to 50 videos — ~40ms per batch over Supabase. */
async function upsertVideosBatch(rows: RawVideoRow[]): Promise<void> {
  if (rows.length === 0) return;

  const now = new Date();
  const values = rows.map(
    (r) =>
      Prisma.sql`(
        ${r.id},
        ${r.channelId},
        ${r.title},
        ${r.description},
        ${r.thumbnail},
        ${r.thumbnailHigh},
        ${r.publishedAt},
        ${r.duration},
        ${r.durationSeconds},
        ${r.isShort},
        ${r.viewCount},
        ${r.likeCount},
        ${r.commentCount},
        ${r.tags}::text[],
        false,
        false,
        ${now},
        ${now}
      )`
  );

  await prisma.$executeRaw(
    Prisma.sql`
      INSERT INTO "youtube_videos" (
        "id", "channelId", "title", "description", "thumbnail", "thumbnailHigh",
        "publishedAt", "duration", "durationSeconds", "isShort",
        "viewCount", "likeCount", "commentCount", "tags",
        "isHidden", "isFeatured", "createdAt", "updatedAt"
      )
      VALUES ${Prisma.join(values)}
      ON CONFLICT ("id") DO UPDATE SET
        "channelId" = EXCLUDED."channelId",
        "title" = EXCLUDED."title",
        "description" = EXCLUDED."description",
        "thumbnail" = EXCLUDED."thumbnail",
        "thumbnailHigh" = EXCLUDED."thumbnailHigh",
        "publishedAt" = EXCLUDED."publishedAt",
        "duration" = EXCLUDED."duration",
        "durationSeconds" = EXCLUDED."durationSeconds",
        "isShort" = EXCLUDED."isShort",
        "viewCount" = EXCLUDED."viewCount",
        "likeCount" = EXCLUDED."likeCount",
        "commentCount" = EXCLUDED."commentCount",
        "tags" = EXCLUDED."tags",
        "updatedAt" = EXCLUDED."updatedAt"
    `
  );
}

async function hydrateAndUpsertChunk(videoIds: string[], channelId: string): Promise<number> {
  if (videoIds.length === 0) return 0;
  const vData = await ytFetchJson(
    `/videos?part=snippet,contentDetails,statistics&id=${encodeURIComponent(videoIds.join(','))}`
  );
  const items: any[] = Array.isArray(vData?.items) ? vData.items : [];
  const rows: RawVideoRow[] = [];

  for (const item of items) {
    const id = String(item.id);
    const snippet = item.snippet || {};
    const stats = item.statistics || {};
    const { seconds, formatted } = parseIsoDuration(item?.contentDetails?.duration);
    const title = String(snippet.title || '').trim();
    const description = String(snippet.description || '').trim();
    const tags: string[] = Array.isArray(snippet.tags)
      ? snippet.tags.slice(0, 12).map((t: any) => String(t))
      : [];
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

    const publishedAt = snippet.publishedAt ? new Date(snippet.publishedAt) : new Date();

    rows.push({
      id,
      channelId,
      title,
      description,
      thumbnail: thumbMed,
      thumbnailHigh: thumbHigh,
      publishedAt: Number.isNaN(publishedAt.getTime()) ? new Date() : publishedAt,
      duration: formatted,
      durationSeconds: seconds,
      isShort,
      viewCount: Math.min(2_147_483_647, Number(stats.viewCount || 0) || 0),
      likeCount: Math.min(2_147_483_647, Number(stats.likeCount || 0) || 0),
      commentCount: Math.min(2_147_483_647, Number(stats.commentCount || 0) || 0),
      tags,
    });
  }

  await upsertVideosBatch(rows);
  return rows.length;
}

export async function syncYouTubeChannelNow(options: {
  mode?: 'incremental' | 'full';
  overrideChannelId?: string;
} = {}): Promise<{ syncedCount: number; channel: YouTubeChannelInfo }> {
  if (activeSyncPromise) return activeSyncPromise;

  const mode = options.mode || 'incremental';

  activeSyncPromise = (async () => {
    const cfg = await getStoredConfig();
    const channelId = (options.overrideChannelId || cfg.channelId || config.youtube.channelId || '').trim();
    if (!channelId) {
      throw new Error('YOUTUBE_CHANNEL_ID is not configured.');
    }

    syncProgress.isSyncing = true;
    syncProgress.mode = mode;
    syncProgress.pagesFetched = 0;
    syncProgress.videosProcessed = 0;
    syncProgress.totalChannelVideos = 0;
    syncProgress.startedAt = new Date().toISOString();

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
      syncProgress.totalChannelVideos = channelInfo.videoCount;
      await saveStoredChannel(channelInfo);

      // 2. Paginate uploads playlist (incremental stops once existing pages are reached; full walks entire playlist)
      let nextPageToken: string | undefined;
      let totalProcessed = 0;
      let consecutiveAllExistingPages = 0;
      // Safety ceiling: 600 pages * 50 = 30,000 videos (YouTube uploads playlist API returns up to ~20,000)
      const maxPages = mode === 'full' ? 600 : 10;

      while (uploadsPlaylistId && syncProgress.pagesFetched < maxPages) {
        const tokenParam = nextPageToken ? `&pageToken=${encodeURIComponent(nextPageToken)}` : '';
        const plData = await ytFetchJson(
          `/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsPlaylistId)}&maxResults=50${tokenParam}`
        );
        const items: any[] = Array.isArray(plData?.items) ? plData.items : [];
        if (items.length === 0) break;

        const pageVideoIds: string[] = [];
        for (const item of items) {
          const vid = item?.contentDetails?.videoId;
          if (vid && !pageVideoIds.includes(vid)) pageVideoIds.push(vid);
        }

        // In incremental mode, check how many IDs are already stored so we stop once caught up
        if (mode === 'incremental' && pageVideoIds.length > 0) {
          const existing = await prisma.youtube_videos.findMany({
            where: { id: { in: pageVideoIds } },
            select: { id: true },
          });
          if (existing.length === pageVideoIds.length) {
            consecutiveAllExistingPages += 1;
          } else {
            consecutiveAllExistingPages = 0;
          }
        }

        const upserted = await hydrateAndUpsertChunk(pageVideoIds, channelId);
        totalProcessed += upserted;
        syncProgress.pagesFetched += 1;
        syncProgress.videosProcessed = totalProcessed;

        if (mode === 'full' && syncProgress.pagesFetched % 20 === 0) {
          console.log(
            `📺 YouTube full sync progress: ${totalProcessed.toLocaleString()} videos synced (${syncProgress.pagesFetched} pages)...`
          );
        }

        if (mode === 'incremental' && consecutiveAllExistingPages >= 2) {
          break;
        }

        nextPageToken = plData?.nextPageToken;
        if (!nextPageToken) break;
      }

      const syncedAt = new Date().toISOString();
      await saveStoredConfig({
        ...cfg,
        channelId,
        lastSyncedAt: syncedAt,
        lastFullSyncAt: mode === 'full' ? syncedAt : cfg.lastFullSyncAt,
        lastSyncError: null,
      });

      console.log(
        `✅ YouTube ${mode} sync finished: ${totalProcessed.toLocaleString()} videos processed from ${channelInfo.title} (${channelId})`
      );
      return { syncedCount: totalProcessed, channel: channelInfo };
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
    syncProgress.isSyncing = false;
    syncProgress.mode = null;
  });

  return activeSyncPromise;
}

function isIncrementalSyncDue(cfg: YouTubeVideosConfig): boolean {
  if (!cfg.autoSyncEnabled) return false;
  if (!cfg.lastSyncedAt) return true;
  const ageMs = Date.now() - new Date(cfg.lastSyncedAt).getTime();
  return ageMs >= Math.max(5, cfg.syncIntervalMinutes) * 60_000;
}

/** Called once on server startup to ensure automatic YouTube syncing runs in the background. */
export function startYouTubeAutoSyncScheduler(): void {
  if (!config.youtube.apiKey || !config.youtube.channelId) return;

  (async () => {
    try {
      const cfg = await getStoredConfig();
      const existingCount = await prisma.youtube_videos.count({
        where: { channelId: cfg.channelId || config.youtube.channelId },
      });
      if (existingCount < 100 && !cfg.lastFullSyncAt) {
        console.log('📺 Starting initial full YouTube channel backfill in background...');
        await syncYouTubeChannelNow({ mode: 'full' });
      } else if (isIncrementalSyncDue(cfg)) {
        await syncYouTubeChannelNow({ mode: 'incremental' });
      }
    } catch (err: any) {
      console.warn('⚠️ Initial YouTube auto-sync notice:', err?.message);
    }
  })();

  if (schedulerTimer) clearInterval(schedulerTimer);
  schedulerTimer = setInterval(async () => {
    try {
      const cfg = await getStoredConfig();
      if (isIncrementalSyncDue(cfg)) {
        await syncYouTubeChannelNow({ mode: 'incremental' });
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

export interface AdminVideosQuery {
  page?: number;
  limit?: number;
  filter?: 'all' | 'videos' | 'shorts' | 'hidden';
  search?: string;
}

export const videoService = {
  getSyncProgress(): SyncProgressState {
    return { ...syncProgress };
  },

  async getPublicVideos(query: PublicVideosQuery = {}) {
    const [cfg, channel] = await Promise.all([getStoredConfig(), getStoredChannel()]);
    const channelId = cfg.channelId || config.youtube.channelId;

    // Trigger non-blocking incremental sync if stale
    if (cfg.autoSyncEnabled && isIncrementalSyncDue(cfg) && config.youtube.apiKey && !activeSyncPromise) {
      syncYouTubeChannelNow({ mode: 'incremental' }).catch((err) => {
        console.warn('⚠️ Background YouTube refresh failed:', err?.message);
      });
    }

    const baseWhere: Prisma.youtube_videosWhereInput = {
      channelId,
      isHidden: false,
    };

    const filteredWhere: Prisma.youtube_videosWhereInput = { ...baseWhere };
    if (query.type === 'videos') {
      filteredWhere.isShort = false;
    } else if (query.type === 'shorts') {
      filteredWhere.isShort = true;
    }

    const q = (query.search || '').trim();
    if (q) {
      filteredWhere.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    const sort = query.sort || 'newest';
    const orderBy: Prisma.youtube_videosOrderByWithRelationInput =
      sort === 'popular'
        ? { viewCount: 'desc' }
        : sort === 'oldest'
          ? { publishedAt: 'asc' }
          : { publishedAt: 'desc' };

    const limit = Math.max(1, Math.min(48, Number(query.limit) || 12));
    const requestedPage = Math.max(1, Number(query.page) || 1);

    const [allCount, fullVideosCount, shortsCount, filteredTotal, featuredRow] = await Promise.all([
      prisma.youtube_videos.count({ where: baseWhere }),
      prisma.youtube_videos.count({ where: { ...baseWhere, isShort: false } }),
      prisma.youtube_videos.count({ where: { ...baseWhere, isShort: true } }),
      prisma.youtube_videos.count({ where: filteredWhere }),
      prisma.youtube_videos.findFirst({
        where: cfg.featuredVideoId
          ? { ...baseWhere, id: cfg.featuredVideoId }
          : { ...baseWhere, isShort: false },
        orderBy: { publishedAt: 'desc' },
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
    const page = Math.min(requestedPage, totalPages);
    const skip = (page - 1) * limit;

    const rows = await prisma.youtube_videos.findMany({
      where: filteredWhere,
      orderBy,
      skip,
      take: limit,
    });

    const fallbackFeatured =
      featuredRow ||
      (await prisma.youtube_videos.findFirst({
        where: baseWhere,
        orderBy: { publishedAt: 'desc' },
      }));

    return {
      channel,
      config: {
        pageTitle: cfg.pageTitle,
        pageSubtitle: cfg.pageSubtitle,
        featuredVideoId: fallbackFeatured?.id || null,
        lastSyncedAt: cfg.lastSyncedAt,
        autoSyncEnabled: cfg.autoSyncEnabled,
      },
      featuredVideo: fallbackFeatured ? mapDbVideoToDto(fallbackFeatured) : null,
      videos: rows.map(mapDbVideoToDto),
      counts: {
        all: allCount,
        videos: fullVideosCount,
        shorts: shortsCount,
      },
      pagination: {
        page,
        limit,
        total: filteredTotal,
        totalPages,
      },
      syncProgress: this.getSyncProgress(),
    };
  },

  async getAdminOverview(query: AdminVideosQuery = {}) {
    const [cfg, channel] = await Promise.all([getStoredConfig(), getStoredChannel()]);
    const channelId = cfg.channelId || config.youtube.channelId;

    const baseWhere: Prisma.youtube_videosWhereInput = { channelId };
    const filteredWhere: Prisma.youtube_videosWhereInput = { channelId };

    if (query.filter === 'videos') {
      filteredWhere.isShort = false;
    } else if (query.filter === 'shorts') {
      filteredWhere.isShort = true;
    } else if (query.filter === 'hidden') {
      filteredWhere.isHidden = true;
    }

    const q = (query.search || '').trim();
    if (q) {
      filteredWhere.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { id: { contains: q, mode: 'insensitive' } },
      ];
    }

    const limit = Math.max(10, Math.min(100, Number(query.limit) || 25));
    const requestedPage = Math.max(1, Number(query.page) || 1);

    const [totalSynced, fullVideosCount, shortsCount, hiddenCount, filteredTotal] = await Promise.all([
      prisma.youtube_videos.count({ where: baseWhere }),
      prisma.youtube_videos.count({ where: { ...baseWhere, isShort: false } }),
      prisma.youtube_videos.count({ where: { ...baseWhere, isShort: true } }),
      prisma.youtube_videos.count({ where: { ...baseWhere, isHidden: true } }),
      prisma.youtube_videos.count({ where: filteredWhere }),
    ]);

    const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));
    const page = Math.min(requestedPage, totalPages);

    const rows = await prisma.youtube_videos.findMany({
      where: filteredWhere,
      orderBy: [{ isFeatured: 'desc' }, { publishedAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      hasApiKey: Boolean(config.youtube.apiKey),
      isSyncing: syncProgress.isSyncing,
      syncProgress: this.getSyncProgress(),
      channel,
      config: cfg,
      counts: {
        total: totalSynced,
        videos: fullVideosCount,
        shorts: shortsCount,
        hidden: hiddenCount,
      },
      pagination: {
        page,
        limit,
        total: filteredTotal,
        totalPages,
      },
      videos: rows.map(mapDbVideoToDto),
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
      syncYouTubeChannelNow({ mode: 'full', overrideChannelId: next.channelId }).catch((err) => {
        console.warn('⚠️ Channel switch full sync notice:', err?.message);
      });
    }

    return this.getAdminOverview();
  },

  async updateVideoVisibility(
    videoId: string,
    opts: { hidden?: boolean; featured?: boolean }
  ) {
    const current = await getStoredConfig();

    if (typeof opts.hidden === 'boolean') {
      await prisma.youtube_videos.updateMany({
        where: { id: videoId },
        data: { isHidden: opts.hidden },
      });
    }

    let featuredVideoId = current.featuredVideoId;
    if (opts.featured === true) {
      await prisma.youtube_videos.updateMany({
        where: { isFeatured: true },
        data: { isFeatured: false },
      });
      await prisma.youtube_videos.updateMany({
        where: { id: videoId },
        data: { isFeatured: true, isHidden: false },
      });
      featuredVideoId = videoId;
    } else if (opts.featured === false) {
      await prisma.youtube_videos.updateMany({
        where: { id: videoId },
        data: { isFeatured: false },
      });
      if (featuredVideoId === videoId) featuredVideoId = null;
    }

    await saveStoredConfig({
      ...current,
      featuredVideoId,
    });

    return this.getAdminOverview();
  },

  syncNow: syncYouTubeChannelNow,

  async getPublicVideoBySlugOrId(slugOrId: string) {
    const raw = (slugOrId || '').trim();
    if (!raw) return null;

    // YouTube video IDs are 11 chars [A-Za-z0-9_-]. URL format: "<slug>-<11-char-id>" or "<11-char-id>"
    const idCandidates: string[] = [];
    if (/^[A-Za-z0-9_-]{11}$/.test(raw)) {
      idCandidates.push(raw);
    } else if (raw.length > 11) {
      const tail = raw.slice(-11);
      if (/^[A-Za-z0-9_-]{11}$/.test(tail)) {
        idCandidates.push(tail);
      }
      const lastDash = raw.lastIndexOf('-');
      if (lastDash !== -1) {
        const afterDash = raw.slice(lastDash + 1);
        if (afterDash && !idCandidates.includes(afterDash)) {
          idCandidates.push(afterDash);
        }
      }
    }
    if (!idCandidates.includes(raw)) idCandidates.push(raw);

    const [cfg, channel] = await Promise.all([getStoredConfig(), getStoredChannel()]);
    const channelId = cfg.channelId || config.youtube.channelId;

    let videoRow = null;
    for (const candidate of idCandidates) {
      videoRow = await prisma.youtube_videos.findFirst({
        where: {
          channelId,
          isHidden: false,
          id: { equals: candidate, mode: 'insensitive' },
        },
      });
      if (videoRow) break;
    }

    if (!videoRow) return null;

    // Fetch 8 related videos (prefer same type: full vs short, newest around/recent)
    const relatedRows = await prisma.youtube_videos.findMany({
      where: {
        channelId,
        isHidden: false,
        id: { not: videoRow.id },
        isShort: videoRow.isShort,
      },
      orderBy: { publishedAt: 'desc' },
      take: 8,
    });

    return {
      channel,
      video: mapDbVideoToDto(videoRow),
      relatedVideos: relatedRows.map(mapDbVideoToDto),
    };
  },
};
