import { apiClient } from './apiClient';

export interface YouTubeChannelInfo {
  id: string;
  title: string;
  description: string;
  customUrl?: string;
  thumbnail: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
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

export interface SyncProgressState {
  isSyncing: boolean;
  mode: 'incremental' | 'full' | null;
  pagesFetched: number;
  videosProcessed: number;
  totalChannelVideos: number;
  startedAt: string | null;
}

export interface PublicVideosResponse {
  channel: YouTubeChannelInfo | null;
  config: {
    pageTitle: string;
    pageSubtitle: string;
    featuredVideoId: string | null;
    lastSyncedAt: string | null;
    autoSyncEnabled: boolean;
  };
  featuredVideo: SyncedYouTubeVideo | null;
  videos: SyncedYouTubeVideo[];
  counts: {
    all: number;
    videos: number;
    shorts: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  syncProgress?: SyncProgressState;
}

export interface YouTubeAdminConfig {
  channelId: string;
  autoSyncEnabled: boolean;
  syncIntervalMinutes: number;
  pageTitle: string;
  pageSubtitle: string;
  featuredVideoId: string | null;
  lastSyncedAt: string | null;
  lastFullSyncAt?: string | null;
  lastSyncError: string | null;
}

export interface AdminVideosOverviewResponse {
  hasApiKey: boolean;
  isSyncing: boolean;
  syncProgress: SyncProgressState;
  channel: YouTubeChannelInfo | null;
  config: YouTubeAdminConfig;
  counts: {
    total: number;
    videos: number;
    shorts: number;
    hidden: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  videos: SyncedYouTubeVideo[];
}

export interface PublicVideoDetailResponse {
  channel: YouTubeChannelInfo | null;
  video: SyncedYouTubeVideo;
  relatedVideos: SyncedYouTubeVideo[];
}

export function buildVideoSlug(video: Pick<SyncedYouTubeVideo, 'id' | 'title'>): string {
  const base = (video.title || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/g, '');
  const idPart = (video.id || '').toLowerCase();
  return base ? `${base}-${idPart}` : idPart;
}

export function getVideoDetailPath(video: Pick<SyncedYouTubeVideo, 'id' | 'title'>): string {
  return `/videos/${buildVideoSlug(video)}`;
}

function extractData<T>(res: any): T {
  if (res && typeof res === 'object' && 'data' in res && res.data !== undefined) {
    return res.data as T;
  }
  return res as T;
}

export const videoService = {
  async fetchPublicVideos(params: {
    page?: number;
    limit?: number;
    type?: 'all' | 'videos' | 'shorts';
    search?: string;
    sort?: 'newest' | 'popular' | 'oldest';
  } = {}): Promise<PublicVideosResponse> {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.type && params.type !== 'all') qs.set('type', params.type);
    if (params.search?.trim()) qs.set('search', params.search.trim());
    if (params.sort) qs.set('sort', params.sort);
    const query = qs.toString();
    const res = await apiClient.get<any>(`/api/videos${query ? `?${query}` : ''}`);
    return extractData<PublicVideosResponse>(res);
  },

  async fetchPublicVideoDetail(slugOrId: string): Promise<PublicVideoDetailResponse> {
    const res = await apiClient.get<any>(`/api/videos/${encodeURIComponent(slugOrId)}`);
    return extractData<PublicVideoDetailResponse>(res);
  },

  async fetchAdminVideos(params: {
    page?: number;
    limit?: number;
    filter?: 'all' | 'videos' | 'shorts' | 'hidden';
    search?: string;
  } = {}): Promise<AdminVideosOverviewResponse> {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.filter && params.filter !== 'all') qs.set('filter', params.filter);
    if (params.search?.trim()) qs.set('search', params.search.trim());
    const query = qs.toString();
    const res = await apiClient.get<any>(`/api/admin/videos${query ? `?${query}` : ''}`);
    return extractData<AdminVideosOverviewResponse>(res);
  },

  async triggerAdminSync(mode: 'incremental' | 'full' = 'incremental'): Promise<{
    message?: string;
    data: AdminVideosOverviewResponse;
  }> {
    const res = await apiClient.post<any>('/api/admin/videos/sync', { mode });
    return {
      message: res?.message,
      data: extractData<AdminVideosOverviewResponse>(res),
    };
  },

  async updateAdminConfig(
    payload: Partial<
      Pick<
        YouTubeAdminConfig,
        'channelId' | 'autoSyncEnabled' | 'syncIntervalMinutes' | 'pageTitle' | 'pageSubtitle' | 'featuredVideoId'
      >
    >
  ): Promise<AdminVideosOverviewResponse> {
    const res = await apiClient.patch<any>('/api/admin/videos/config', payload);
    return extractData<AdminVideosOverviewResponse>(res);
  },

  async updateVideoVisibility(
    videoId: string,
    payload: { hidden?: boolean; featured?: boolean }
  ): Promise<AdminVideosOverviewResponse> {
    const res = await apiClient.patch<any>(
      `/api/admin/videos/${encodeURIComponent(videoId)}/visibility`,
      payload
    );
    return extractData<AdminVideosOverviewResponse>(res);
  },
};
