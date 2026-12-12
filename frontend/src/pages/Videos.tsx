import React, { useState, useEffect, useCallback } from 'react';
import {
  Play,
  Search,
  Share2,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
  Eye,
  ThumbsUp,
  Calendar,
  Film,
  Sparkles,
  Check,
  RefreshCw,
  ShoppingBag,
  SlidersHorizontal,
} from 'lucide-react';
import {
  videoService,
  type PublicVideosResponse,
  type SyncedYouTubeVideo,
} from '../services/videoService';

interface VideosProps {
  onNavigate?: (route: 'home' | 'shop' | 'categories') => void;
  onShowToast?: (message: string, options?: { title?: string; type?: 'success' | 'info' }) => void;
}

const Youtube: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

function formatCompactNumber(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return n.toLocaleString();
}

function formatPublishDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffDays = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const Videos: React.FC<VideosProps> = ({ onNavigate, onShowToast }) => {
  const [data, setData] = useState<PublicVideosResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeType, setActiveType] = useState<'all' | 'videos' | 'shorts'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'popular' | 'oldest'>('newest');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [playingFeaturedInline, setPlayingFeaturedInline] = useState(false);
  const [activeModalVideo, setActiveModalVideo] = useState<SyncedYouTubeVideo | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Debounce search input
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

  // Close modal on Escape and navigate with Left/Right arrows
  useEffect(() => {
    if (!activeModalVideo) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModalVideo(null);
      if (!data?.videos?.length) return;
      const idx = data.videos.findIndex((v) => v.id === activeModalVideo.id);
      if (idx === -1) return;
      if (e.key === 'ArrowRight' && idx < data.videos.length - 1) {
        setActiveModalVideo(data.videos[idx + 1]);
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        setActiveModalVideo(data.videos[idx - 1]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeModalVideo, data?.videos]);

  const handleShare = async (video: SyncedYouTubeVideo, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const shareUrl = video.watchUrl;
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
      // Fallback
      window.open(shareUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const featured = data?.featuredVideo || null;
  const channel = data?.channel || null;
  const videos = data?.videos || [];
  const counts = data?.counts || { all: 0, videos: 0, shorts: 0 };
  const pagination = data?.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 };

  const activeModalIdx = activeModalVideo
    ? videos.findIndex((v) => v.id === activeModalVideo.id)
    : -1;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffafc] via-white to-[#fff5f8] text-[#141219] pb-16">
      {/* 1. Hero Header */}
      <section className="relative overflow-hidden border-b border-[#f0e2ec] bg-gradient-to-br from-[#141219] via-[#24131c] to-[#3a0d17] text-white">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_20%_20%,#D30915,transparent_45%),radial-gradient(circle_at_80%_75%,#f43f5e,transparent_45%)] pointer-events-none" />
        <div className="relative max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-rose-200 text-xs font-bold uppercase tracking-wider mb-3">
                <Youtube className="w-4 h-4 text-[#ff4b55]" />
                <span>Official YouTube Channel • Auto-Synced</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-white mb-3">
                {data?.config?.pageTitle || 'Video Gallery & Reveals'}
              </h1>
              <p className="text-sm sm:text-base text-rose-100/85 leading-relaxed max-w-2xl">
                {data?.config?.pageSubtitle ||
                  'Watch our latest YouTube videos, tours, and behind-the-scenes clips — automatically synced straight from our official channel.'}
              </p>
            </div>

            {/* Channel Summary Card */}
            {channel && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5 shrink-0">
                {channel.thumbnail && (
                  <img
                    src={channel.thumbnail}
                    alt={channel.title}
                    className="w-14 h-14 rounded-full object-cover border-2 border-white/30 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="font-bold text-white text-sm sm:text-base truncate max-w-[240px]">
                    {channel.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-rose-100/80 mt-1">
                    <span>{formatCompactNumber(channel.subscriberCount)} subscribers</span>
                    <span>•</span>
                    <span>{formatCompactNumber(channel.videoCount)} videos</span>
                    <span>•</span>
                    <span>{formatCompactNumber(channel.viewCount)} views</span>
                  </div>
                </div>
                <a
                  href={channel.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D30915] hover:bg-[#b50711] text-white text-xs font-black uppercase tracking-wider shadow-lg transition-all shrink-0"
                >
                  <Youtube className="w-4 h-4" />
                  <span>Subscribe</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        {/* 2. Featured Video Showcase (only on page 1 when not searching) */}
        {featured && page === 1 && !debouncedSearch && activeType === 'all' && (
          <section className="mb-10 sm:mb-12">
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#D30915]">
                <Sparkles className="w-4 h-4" />
                <span>Featured Video</span>
              </div>
              {data?.config?.lastSyncedAt && (
                <span className="text-xs text-[#716d77]">
                  Last synced {formatPublishDate(data.config.lastSyncedAt)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-white rounded-3xl border border-[#eedbe6] shadow-[0_12px_36px_rgba(20,18,25,0.06)] overflow-hidden p-4 sm:p-6">
              <div className="lg:col-span-7 relative aspect-video rounded-2xl overflow-hidden bg-black group">
                {playingFeaturedInline ? (
                  <iframe
                    src={featured.embedUrl}
                    title={featured.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setPlayingFeaturedInline(true)}
                    className="w-full h-full relative text-left cursor-pointer"
                    aria-label={`Play ${featured.title}`}
                  >
                    <img
                      src={featured.thumbnailHigh || featured.thumbnail}
                      alt={featured.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#D30915]/95 group-hover:bg-[#D30915] group-hover:scale-110 text-white flex items-center justify-center shadow-[0_12px_32px_rgba(211,9,21,0.5)] transition-all">
                        <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white ml-1" />
                      </span>
                    </div>
                    <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-black/80 text-white text-xs font-bold">
                      {featured.duration}
                    </span>
                  </button>
                )}
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between gap-4 py-1">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="px-2.5 py-1 rounded-full bg-rose-50 text-[#D30915] border border-rose-200 text-[11px] font-bold uppercase tracking-wider">
                      {featured.isShort ? 'YouTube Short' : 'Featured Tour'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#716d77]">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatPublishDate(featured.publishedAt)}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-[#141219] leading-snug mb-3">
                    {featured.title}
                  </h2>
                  {featured.description && (
                    <p className="text-sm text-[#55505a] leading-relaxed line-clamp-4 whitespace-pre-line">
                      {featured.description}
                    </p>
                  )}
                </div>

                <div className="space-y-4 pt-3 border-t border-[#f3e6ee]">
                  <div className="flex items-center gap-4 text-xs font-semibold text-[#55505a]">
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-[#D30915]" />
                      {formatCompactNumber(featured.viewCount)} views
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ThumbsUp className="w-4 h-4 text-[#D30915]" />
                      {formatCompactNumber(featured.likeCount)} likes
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPlayingFeaturedInline(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D30915] hover:bg-[#b50711] text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer transition-all"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Watch Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleShare(featured, e)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#fff1f2] border border-[#e8dfe5] text-[#141219] text-xs font-bold cursor-pointer transition-all"
                    >
                      {copiedId === featured.id ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-4 h-4" />
                          <span>Share Video</span>
                        </>
                      )}
                    </button>
                    <a
                      href={featured.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#fff1f2] border border-[#e8dfe5] text-[#55505a] text-xs font-bold transition-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>YouTube</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* 3. Filter, Search & Sort Controls */}
        <section className="mb-7 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-3.5 sm:p-4 rounded-2xl border border-[#eedbe6] shadow-2xs">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Videos', count: counts.all },
                { id: 'videos', label: 'Full Videos', count: counts.videos },
                { id: 'shorts', label: 'Shorts', count: counts.shorts },
              ] as const
            ).map((tab) => {
              const active = activeType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveType(tab.id);
                    setPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#D30915] text-white shadow-sm'
                      : 'bg-[#fff7fa] text-[#55505a] hover:bg-[#fff1f2] hover:text-[#D30915] border border-[#f0e2ec]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-[#716d77]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-[#8a858f] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search videos..."
                className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#fffafc] border border-[#e8dfe5] focus:border-[#D30915] focus:ring-2 focus:ring-[#D30915]/10 text-xs sm:text-sm outline-none transition-all"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8a858f] hover:text-[#141219] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#8a858f] absolute left-3 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as 'newest' | 'popular' | 'oldest');
                  setPage(1);
                }}
                aria-label="Sort videos"
                className="h-10 pl-8 pr-7 rounded-xl bg-[#fffafc] border border-[#e8dfe5] focus:border-[#D30915] text-xs font-bold text-[#141219] outline-none cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="popular">Most Popular</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>
          </div>
        </section>

        {/* 4. Video Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-[#eedbe6] overflow-hidden animate-pulse"
              >
                <div className="aspect-video bg-rose-50" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 bg-rose-100/70 rounded w-5/6" />
                  <div className="h-3 bg-rose-50 rounded w-2/3" />
                  <div className="h-3 bg-rose-50 rounded w-1/3 mt-3" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl border border-[#eedbe6] p-10 text-center">
            <Film className="w-10 h-10 text-[#D30915] mx-auto mb-3" />
            <h3 className="text-lg font-bold text-[#141219] mb-1">Could not load videos</h3>
            <p className="text-sm text-[#716d77] mb-4">{error}</p>
            <button
              type="button"
              onClick={loadVideos}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D30915] text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : videos.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#eedbe6] p-12 text-center">
            <Youtube className="w-11 h-11 text-[#D30915]/70 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-[#141219] mb-1">No matching videos found</h3>
            <p className="text-sm text-[#716d77] mb-4">
              {debouncedSearch
                ? `No videos matched "${debouncedSearch}". Try a different keyword or clear the filter.`
                : 'Videos are currently syncing from our YouTube channel. Please check back in a moment.'}
            </p>
            {(debouncedSearch || activeType !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setActiveType('all');
                  setPage(1);
                }}
                className="px-4 py-2 rounded-xl bg-[#D30915] text-white text-xs font-bold cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {videos.map((video) => (
                <article
                  key={video.id}
                  onClick={() => setActiveModalVideo(video)}
                  className="group bg-white rounded-2xl border border-[#eedbe6] hover:border-[#D30915]/40 shadow-2xs hover:shadow-[0_14px_32px_rgba(20,18,25,0.09)] overflow-hidden transition-all duration-300 cursor-pointer flex flex-col"
                >
                  <div className="relative aspect-video bg-black overflow-hidden">
                    <img
                      src={video.thumbnail}
                      alt={video.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

                    {/* Play overlay */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="w-12 h-12 rounded-full bg-[#D30915]/90 group-hover:bg-[#D30915] group-hover:scale-110 text-white flex items-center justify-center shadow-lg transition-all">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </span>
                    </div>

                    {video.isShort && (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#D30915] text-white text-[10px] font-black uppercase tracking-wider shadow">
                        Short
                      </span>
                    )}

                    <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-bold">
                      {video.duration}
                    </span>
                  </div>

                  <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                    <h3 className="text-sm sm:text-[15px] font-bold text-[#141219] group-hover:text-[#D30915] transition-colors line-clamp-2 leading-snug">
                      {video.title}
                    </h3>

                    <div className="flex items-center justify-between text-xs text-[#716d77] pt-2 border-t border-[#f6eaf1]">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5 text-[#8a858f]" />
                          {formatCompactNumber(video.viewCount)}
                        </span>
                        <span>•</span>
                        <span>{formatPublishDate(video.publishedAt)}</span>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleShare(video, e)}
                        title="Share video"
                        aria-label="Share video"
                        className="p-1.5 rounded-lg hover:bg-[#fff1f2] text-[#716d77] hover:text-[#D30915] transition-colors cursor-pointer"
                      >
                        {copiedId === video.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Share2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* 5. Video Gallery Pagination */}
            {pagination.totalPages > 1 && (
              <nav
                aria-label="Video Gallery Pagination"
                className="mt-10 flex items-center justify-center gap-2 flex-wrap"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#e8dfe5] bg-white text-xs font-bold text-[#141219] hover:border-[#D30915] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                  .filter(
                    (p) =>
                      p === 1 ||
                      p === pagination.totalPages ||
                      Math.abs(p - page) <= 1
                  )
                  .reduce<(number | 'ellipsis')[]>((acc, p, idx, arr) => {
                    if (idx > 0 && p - arr[idx - 1] > 1) acc.push('ellipsis');
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((entry, idx) =>
                    entry === 'ellipsis' ? (
                      <span key={`e-${idx}`} className="px-2 text-xs text-[#8a858f]">
                        ...
                      </span>
                    ) : (
                      <button
                        key={entry}
                        type="button"
                        onClick={() => {
                          setPage(entry);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`w-9 h-9 rounded-xl text-xs font-black transition-all cursor-pointer ${
                          entry === page
                            ? 'bg-[#D30915] text-white shadow-sm'
                            : 'bg-white border border-[#e8dfe5] text-[#141219] hover:border-[#D30915]'
                        }`}
                      >
                        {entry}
                      </button>
                    )
                  )}

                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(pagination.totalPages, p + 1));
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[#e8dfe5] bg-white text-xs font-bold text-[#141219] hover:border-[#D30915] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </nav>
            )}
          </>
        )}

        {/* 6. Bottom Store CTA */}
        <section className="mt-14 rounded-3xl bg-gradient-to-r from-[#fff1f2] via-[#fff7fa] to-[#fbf5ff] border border-[#eedbe6] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg sm:text-xl font-black text-[#141219] mb-1">
              Ready to Unbox Your Own Surprise?
            </h3>
            <p className="text-xs sm:text-sm text-[#55505a]">
              Explore our signature cash candles, jewelry reveals, bath bombs, and curated collections.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate?.('shop')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D30915] hover:bg-[#b50711] text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer transition-all shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Shop All Products</span>
          </button>
        </section>
      </div>

      {/* 7. Video Player Modal Lightbox */}
      {activeModalVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setActiveModalVideo(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeModalVideo.title}
        >
          <div
            className="relative w-full max-w-4xl bg-white rounded-3xl overflow-hidden shadow-2xl border border-[#eedbe6] max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-[#f0e2ec] bg-[#fffafc]">
              <div className="flex items-center gap-2 min-w-0">
                <Youtube className="w-5 h-5 text-[#D30915] shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-[#141219] truncate">
                  {activeModalVideo.title}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalVideo(null)}
                aria-label="Close video player"
                className="p-2 rounded-xl hover:bg-[#fff1f2] text-[#716d77] hover:text-[#D30915] cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-video bg-black w-full shrink-0">
              <iframe
                key={activeModalVideo.id}
                src={activeModalVideo.embedUrl}
                title={activeModalVideo.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#55505a]">
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-[#D30915]" />
                    {formatCompactNumber(activeModalVideo.viewCount)} views
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ThumbsUp className="w-4 h-4 text-[#D30915]" />
                    {formatCompactNumber(activeModalVideo.likeCount)} likes
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#8a858f]" />
                    {formatPublishDate(activeModalVideo.publishedAt)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => handleShare(activeModalVideo, e)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#fff7fa] hover:bg-[#fff1f2] border border-[#e8dfe5] text-xs font-bold text-[#141219] cursor-pointer"
                  >
                    {copiedId === activeModalVideo.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share</span>
                      </>
                    )}
                  </button>
                  <a
                    href={activeModalVideo.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D30915] hover:bg-[#b50711] text-white text-xs font-bold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Watch on YouTube</span>
                  </a>
                </div>
              </div>

              {activeModalVideo.description && (
                <p className="text-xs sm:text-sm text-[#55505a] leading-relaxed whitespace-pre-line bg-[#fffafc] p-3.5 rounded-xl border border-[#f0e2ec] max-h-36 overflow-y-auto">
                  {activeModalVideo.description}
                </p>
              )}

              {activeModalIdx !== -1 && videos.length > 1 && (
                <div className="flex items-center justify-between pt-2 border-t border-[#f0e2ec]">
                  <button
                    type="button"
                    disabled={activeModalIdx <= 0}
                    onClick={() => setActiveModalVideo(videos[activeModalIdx - 1])}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e8dfe5] text-xs font-bold text-[#141219] hover:border-[#D30915] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous Video</span>
                  </button>
                  <span className="text-xs text-[#8a858f] font-semibold">
                    {activeModalIdx + 1} / {videos.length}
                  </span>
                  <button
                    type="button"
                    disabled={activeModalIdx >= videos.length - 1}
                    onClick={() => setActiveModalVideo(videos[activeModalIdx + 1])}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e8dfe5] text-xs font-bold text-[#141219] hover:border-[#D30915] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <span>Next Video</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
