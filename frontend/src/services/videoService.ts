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
}

export interface YouTubeAdminConfig {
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

export interface AdminVideosOverviewResponse {
  hasApiKey: boolean;
  isSyncing: boolean;
  channel: YouTubeChannelInfo | null;
  config: YouTubeAdminConfig;
  videos: SyncedYouTubeVideo[];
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

  async fetchAdminVideos(): Promise<AdminVideosOverviewResponse> {
    const res = await apiClient.get<any>('/api/admin/videos');
    return extractData<AdminVideosOverviewResponse>(res);
  },

  async triggerAdminSync(): Promise<{ message?: string; data: AdminVideosOverviewResponse }> {
    const res = await apiClient.post<any>('/api/admin/videos/sync', {});
    return {
      message: res?.message,
      data: extractData<AdminVideosOverviewResponse>(res),
    };
  },

  async updateAdminConfig(
    payload: Partial<Pick<YouTubeAdminConfig, 'channelId' | 'autoSyncEnabled' | 'syncIntervalMinutes' | 'maxVideos' | 'pageTitle' | 'pageSubtitle' | 'featuredVideoId'>>
  ): Promise<AdminVideosOverviewResponse> {
    const res = await apiClient.patch<any>('/api/admin/videos/config', payload);
    return extractData<AdminVideosOverviewResponse>(res);
  },

  async updateVideoVisibility(
    videoId: string,
    payload: { hidden?: boolean; featured?: boolean }
  ): Promise<AdminVideosOverviewResponse> {
    const res = await apiClient.patch<any>(`/api/admin/videos/${encodeURIComponent(videoId)}/visibility`, payload);
    return extractData<AdminVideosOverviewResponse>(res);
  },
};
