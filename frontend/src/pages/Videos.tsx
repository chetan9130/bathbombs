import React, { useState, useEffect, useCallback } from 'react';
import {
  Play,
  Search,
  Share2,
  X,
  ChevronLeft,
  ChevronRight,
  Eye,
  Film,
  Check,
  RefreshCw,
} from 'lucide-react';
import {
  videoService,
  getVideoDetailPath,
  type PublicVideosResponse,
  type SyncedYouTubeVideo,
} from '../services/videoService';

interface VideosProps {
  onNavigate?: (route: 'home' | 'shop' | 'categories') => void;
  onSelectVideo?: (video: SyncedYouTubeVideo) => void;
  onShowToast?: (message: string, options?: { title?: string; type?: 'success' | 'info' }) => void;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const Videos: React.FC<VideosProps> = ({ onSelectVideo, onShowToast }) => {
  const [data, setData] = useState<PublicVideosResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeType, setActiveType] = useState<'all' | 'videos' | 'shorts'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'oldest'>('newest');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadVideos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await videoService.fetchPublicVideos({
        page,
        limit: 12,
        type: activeType,
        sort: sortBy,
        search: debouncedSearch,
      });
      setData(res);
    } catch (err: any) {
      setError(err?.message || 'Unable to load videos right now.');
    } finally {
      setLoading(false);
    }
  }, [page, activeType, sortBy, debouncedSearch]);

  useEffect(() => {
    loadVideos();
  }, [loadVideos]);

  const handleOpenVideo = (video: SyncedYouTubeVideo, e?: React.MouseEvent) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
    if (e) e.preventDefault();
    onSelectVideo?.(video);
  };

  const handleShare = async (video: SyncedYouTubeVideo, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${getVideoDetailPath(video)}`
        : video.watchUrl;
    try {
      if (navigator.share) {
        await navigator.share({ title: video.title, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(video.id);
      setTimeout(() => setCopiedId((prev) => (prev === video.id ? null : prev)), 2000);
      onShowToast?.('Video link copied to clipboard!', { title: 'Share Video', type: 'success' });
    } catch {
      window.open(video.watchUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const videos = data?.videos || [];
  const counts = data?.counts || { all: 0, videos: 0, shorts: 0 };
  const pagination = data?.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 };
  const rangeStart = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const rangeEnd = Math.min(pagination.total, pagination.page * pagination.limit);

  const filterTabs: Array<{ id: 'all' | 'videos' | 'shorts'; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'shorts', label: 'Shorts', count: counts.shorts },
    { id: 'videos', label: 'Full Videos', count: counts.videos },
  ];

  const pageNumbers = Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
    .filter((p) => p === 1 || p === pagination.totalPages || Math.abs(p - page) <= 1)
    .reduce<(number | 'ellipsis')[]>((acc, p, idx, arr) => {
      if (idx > 0 && p - arr[idx - 1] > 1) acc.push('ellipsis');
      acc.push(p);
      return acc;
    }, []);

  return (
    <div className="min-h-screen bg-white text-[#101114] pb-16">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
        {/* 1. Centered Editorial Hero Header (matches modularhome.com/videos) */}
        <div className="max-w-3xl mx-auto text-center mb-10">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-50 border border-rose-200/80 text-[#101114] text-[11px] font-black uppercase tracking-wider mb-4">
            <Film className="w-3.5 h-3.5 text-[#D30915]" />
            <span>HD Video Gallery &amp; Official Channel</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-[#101114] leading-[1.05]">
            {data?.config?.pageTitle || 'Video Gallery & Reveals'}
          </h1>

          <p className="mt-4 text-sm sm:text-base text-[#6b7280] leading-relaxed">
            {data?.config?.pageSubtitle ||
              'Watch our latest YouTube videos, tours, unboxings, and Shorts — automatically synced straight from our official channel.'}
          </p>

          {/* Centered Rounded-Full Search Bar */}
          <div className="mt-8 max-w-md mx-auto">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6b7280] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search videos by keyword or title..."
                className="w-full bg-[#f8f9fa] border border-[#e5e7eb] pl-11 pr-9 py-3 text-xs sm:text-sm text-[#101114] rounded-full focus:outline-none focus:border-[#D30915] shadow-2xs transition-all"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#101114] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2. Centered Pill Filter Tabs + Showing Count Row */}
        <div className="mb-8">
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none justify-start sm:justify-center flex-nowrap">
            {filterTabs.map((tab) => {
              const active = activeType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveType(tab.id);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-150 cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#101114] text-white shadow-sm ring-2 ring-[#D30915]/50'
                      : 'bg-gray-100/90 text-gray-700 hover:bg-gray-200/90 hover:text-black'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                      active ? 'bg-[#D30915] text-white' : 'bg-gray-200/80 text-gray-600'
                    }`}
                  >
                    {tab.count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#6b7280] mt-4 px-1 border-b border-gray-100 pb-3">
            <div>
              Showing{' '}
              <span className="font-bold text-[#101114]">
                {rangeStart.toLocaleString()}–{rangeEnd.toLocaleString()}
              </span>{' '}
              of <span className="font-bold text-[#101114]">{pagination.total.toLocaleString()}</span> videos
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="videos-sort" className="text-[11px] font-semibold text-[#6b7280]">
                Sort:
              </label>
              <select
                id="videos-sort"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as 'newest' | 'popular' | 'oldest');
                  setPage(1);
                }}
                className="bg-white border border-gray-200 rounded-lg px-2.5 py-1 text-xs font-bold text-[#101114] focus:outline-none focus:border-[#D30915] cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="popular">Most Viewed</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3. Video Grid (exact modularhome.com/videos card design, linking to /videos/<slug>-<id>) */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col rounded-[18px] overflow-hidden bg-white border border-gray-200 animate-pulse"
              >
                <div className="aspect-[16/9] bg-gray-100" />
                <div className="p-5 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-5/6" />
                  <div className="h-3 bg-gray-100 rounded w-full" />
                  <div className="h-3 bg-gray-100 rounded w-2/3" />
                  <div className="pt-3 border-t border-gray-100 flex justify-between">
                    <div className="h-3 bg-gray-100 rounded w-20" />
                    <div className="h-3 bg-gray-100 rounded w-24" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-[18px] border border-gray-200 bg-white p-12 text-center">
            <Film className="w-10 h-10 text-[#D30915] mx-auto mb-3" />
            <h3 className="text-lg font-extrabold text-[#101114] mb-1">Could not load videos</h3>
            <p className="text-sm text-[#6b7280] mb-4">{error}</p>
            <button
              type="button"
              onClick={loadVideos}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#101114] hover:bg-[#D30915] text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : videos.length === 0 ? (
          <div className="rounded-[18px] border border-gray-200 bg-white p-12 text-center">
            <Film className="w-10 h-10 text-[#D30915]/80 mx-auto mb-3" />
            <h3 className="text-lg font-extrabold text-[#101114] mb-1">No matching videos found</h3>
            <p className="text-sm text-[#6b7280] mb-4">
              {debouncedSearch
                ? `No videos matched "${debouncedSearch}". Try a different keyword.`
                : 'No videos available in this category yet.'}
            </p>
            {(debouncedSearch || activeType !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveType('all');
                  setPage(1);
                }}
                className="px-5 py-2 rounded-full bg-[#101114] text-white text-xs font-bold cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="transition-opacity duration-200 opacity-100">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
              {videos.map((video) => {
                const detailHref = getVideoDetailPath(video);
                return (
                  <div
                    key={video.id}
                    className="group flex flex-col rounded-[18px] overflow-hidden transition-all duration-300 shadow-sm hover:shadow-xl hover:-translate-y-1 bg-white border border-[#e5e7eb] hover:border-[#D30915]"
                  >
                    {/* 16:9 Thumbnail + Centered Play Button */}
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-black/40">
                      <a
                        href={detailHref}
                        onClick={(e) => handleOpenVideo(video, e)}
                        aria-label={`Watch ${video.title}`}
                        className="block absolute inset-0 z-0"
                      >
                        <img
                          src={video.thumbnailHigh || video.thumbnail}
                          alt={video.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/20 opacity-70 group-hover:opacity-40 transition-opacity" />
                      </a>

                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                        <a
                          href={detailHref}
                          onClick={(e) => handleOpenVideo(video, e)}
                          aria-label={`Open ${video.title}`}
                          className="pointer-events-auto cursor-pointer w-13 h-13 rounded-full bg-[#D30915] hover:bg-[#b50711] text-white flex items-center justify-center transition-all duration-300 group-hover:scale-110 shadow-xl"
                        >
                          <Play className="w-5 h-5 ml-0.5 fill-current" />
                        </a>
                      </div>

                      {video.isShort && (
                        <div className="absolute top-3 left-3 z-10 px-2.5 py-0.5 rounded-full bg-[#101114]/85 text-white text-[10px] font-black uppercase tracking-wider">
                          Short
                        </div>
                      )}

                      <div className="absolute bottom-3 right-3 z-10 px-2 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-bold">
                        {video.duration}
                      </div>
                    </div>

                    {/* Card Content */}
                    <div className="p-5 flex flex-col flex-1 justify-between">
                      <div>
                        <a
                          href={detailHref}
                          onClick={(e) => handleOpenVideo(video, e)}
                          className="block"
                        >
                          <h2 className="text-[15px] sm:text-base font-extrabold text-[#101114] group-hover:text-[#D30915] transition-colors line-clamp-2 leading-snug">
                            {video.title}
                          </h2>
                        </a>

                        {video.description && (
                          <p className="mt-2 text-xs text-[#6b7280] line-clamp-2 leading-relaxed">
                            {video.description}
                          </p>
                        )}
                      </div>

                      {/* Card Footer Strip */}
                      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-[#6b7280]">
                        <span className="flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-[#D30915]" />
                          {video.viewCount.toLocaleString()} views
                        </span>

                        <div className="flex items-center gap-2.5">
                          <span>{formatDate(video.publishedAt)}</span>
                          <button
                            type="button"
                            onClick={(e) => handleShare(video, e)}
                            title="Share video"
                            aria-label="Share video"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-stone-100 hover:bg-[#D30915] hover:text-white text-stone-700 text-[10px] font-bold cursor-pointer transition-all duration-200"
                          >
                            {copiedId === video.id ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Share2 className="w-3 h-3" />
                                <span>Share</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. Video Gallery Pagination (exact modularhome.com/videos layout) */}
        {pagination.totalPages > 1 && (
          <nav
            aria-label="Video Gallery Pagination"
            className="mt-12 flex flex-col md:flex-row items-center justify-between gap-4 pt-6 border-t border-gray-100"
          >
            <div className="text-xs text-[#6b7280]">
              Page <span className="font-bold text-[#101114]">{pagination.page.toLocaleString()}</span> of{' '}
              <span className="font-bold text-[#101114]">{pagination.totalPages.toLocaleString()}</span> (
              {pagination.total.toLocaleString()} total videos)
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                aria-label="Previous Page"
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  page <= 1
                    ? 'border-gray-200 text-gray-300 cursor-not-allowed bg-gray-50 select-none'
                    : 'border-gray-200 text-gray-700 hover:bg-gray-100 hover:text-black cursor-pointer bg-white'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Prev</span>
              </button>

              {pageNumbers.map((entry, idx) =>
                entry === 'ellipsis' ? (
                  <span key={`e-${idx}`} className="px-2 text-xs text-gray-400 font-bold select-none">
                    ...
                  </span>
                ) : (
                  <button
                    key={entry}
                    type="button"
                    aria-current={entry === page ? 'page' : undefined}
                    onClick={() => {
                      setPage(entry);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`min-w-9 h-9 px-2.5 rounded-xl flex items-center justify-center text-xs font-extrabold transition-all cursor-pointer ${
                      entry === page
                        ? 'bg-[#101114] text-white shadow-sm ring-2 ring-[#D30915]/60'
                        : 'border border-gray-200 text-gray-700 hover:bg-gray-100 hover:text-black bg-white'
                    }`}
                  >
                    {entry.toLocaleString()}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={page >= pagination.totalPages}
                aria-label="Next Page"
                onClick={() => {
                  setPage((p) => Math.min(pagination.totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                  page >= pagination.totalPages
                    ? 'border-gray-200 text-gray-300 cursor-not-allowed bg-gray-50 select-none'
                    : 'border-gray-200 text-gray-700 hover:bg-gray-100 hover:text-black cursor-pointer bg-white'
                }`}
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
};
