import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Eye,
  ThumbsUp,
  Calendar,
  Clock,
  Share2,
  ExternalLink,
  Check,
  Play,
  ShoppingBag,
  Film,
  RefreshCw,
  Tag,
} from 'lucide-react';
import {
  videoService,
  getVideoDetailPath,
  type PublicVideoDetailResponse,
  type SyncedYouTubeVideo,
} from '../services/videoService';

interface VideoDetailsProps {
  videoSlugOrId: string;
  initialVideo?: SyncedYouTubeVideo | null;
  onNavigate?: (route: 'home' | 'shop' | 'videos') => void;
  onSelectVideo?: (video: SyncedYouTubeVideo) => void;
  onShowToast?: (message: string, options?: { title?: string; type?: 'success' | 'info' }) => void;
}

const YoutubeIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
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

function formatFullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export const VideoDetails: React.FC<VideoDetailsProps> = ({
  videoSlugOrId,
  initialVideo = null,
  onNavigate,
  onSelectVideo,
  onShowToast,
}) => {
  const [detail, setDetail] = useState<PublicVideoDetailResponse | null>(
    initialVideo ? { channel: null, video: initialVideo, relatedVideos: [] } : null
  );
  const [loading, setLoading] = useState(!initialVideo);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!videoSlugOrId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await videoService.fetchPublicVideoDetail(videoSlugOrId);
      setDetail(res);
    } catch (err: any) {
      setError(err?.message || 'This video could not be found.');
    } finally {
      setLoading(false);
    }
  }, [videoSlugOrId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const video = detail?.video || initialVideo;
  const channel = detail?.channel || null;
  const relatedVideos = detail?.relatedVideos || [];

  // Update document title for SEO when video loads
  useEffect(() => {
    if (!video?.title) return;
    document.title = `${video.title} | Videos | ILoveSurprises.com`;
  }, [video?.title]);

  const handleShare = async () => {
    if (!video) return;
    const url =
      typeof window !== 'undefined'
        ? `${window.location.origin}${getVideoDetailPath(video)}`
        : video.watchUrl;
    try {
      if (navigator.share) {
        await navigator.share({ title: video.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onShowToast?.('Video page link copied to clipboard!', { title: 'Share Video', type: 'success' });
    } catch {
      window.open(video.watchUrl, '_blank', 'noopener,noreferrer');
    }
  };

  if (loading && !video) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#fffafc] via-white to-[#fff5f8] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1460px] mx-auto animate-pulse space-y-6">
          <div className="h-5 w-64 bg-rose-100/70 rounded-lg" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              <div className="aspect-video bg-rose-100/70 rounded-3xl" />
              <div className="h-8 w-3/4 bg-rose-100/70 rounded-xl" />
              <div className="h-32 bg-rose-50 rounded-2xl" />
            </div>
            <div className="lg:col-span-4 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 bg-rose-50 rounded-2xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="min-h-[70vh] bg-gradient-to-b from-[#fffafc] via-white to-[#fff5f8] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#eedbe6] p-8 text-center shadow-sm">
          <Film className="w-12 h-12 text-[#D30915] mx-auto mb-3" />
          <h1 className="text-xl font-black text-[#141219] mb-2">Video Not Found</h1>
          <p className="text-sm text-[#716d77] mb-6">
            {error || 'The video you requested could not be found or is no longer available.'}
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate?.('videos')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#D30915] text-white text-xs font-black uppercase tracking-wider cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Videos</span>
            </button>
            <button
              type="button"
              onClick={loadDetail}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#e8dfe5] text-xs font-bold text-[#141219] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const videoJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.description || video.title,
    thumbnailUrl: [video.thumbnailHigh || video.thumbnail],
    uploadDate: video.publishedAt,
    embedUrl: `https://www.youtube.com/embed/${video.id}`,
    contentUrl: video.watchUrl,
    interactionStatistic: {
      '@type': 'InteractionCounter',
      interactionType: { '@type': 'WatchAction' },
      userInteractionCount: video.viewCount,
    },
  };

  const sidebarRelated = relatedVideos.slice(0, 6);
  const bottomRelated = relatedVideos.slice(0, 6);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffafc] via-white to-[#fff5f8] text-[#141219] pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoJsonLd) }}
      />

      {/* Breadcrumb & Back Bar */}
      <div className="border-b border-[#f0e2ec] bg-white/85 backdrop-blur-sm">
        <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#716d77] min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate?.('home');
              }}
              className="hover:text-[#D30915] font-semibold transition-colors shrink-0"
            >
              Home
            </a>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#b5aebc]" />
            <a
              href="/videos"
              onClick={(e) => {
                e.preventDefault();
                onNavigate?.('videos');
              }}
              className="hover:text-[#D30915] font-semibold transition-colors shrink-0"
            >
              Videos
            </a>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#b5aebc]" />
            <span className="text-[#141219] font-bold truncate max-w-[260px] sm:max-w-[480px]">
              {video.title}
            </span>
          </nav>

          <a
            href="/videos"
            onClick={(e) => {
              e.preventDefault();
              onNavigate?.('videos');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#fff7fa] hover:bg-[#fff1f2] border border-[#eedbe6] text-xs font-bold text-[#D30915] transition-all shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Videos</span>
          </a>
        </div>
      </div>

      {/* Main 2-Column Content */}
      <div className="max-w-[1460px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Main Column: Player + Title + Description */}
          <div className="lg:col-span-8 space-y-6">
            {/* Embedded YouTube Player */}
            <div className="rounded-3xl overflow-hidden bg-black shadow-[0_18px_45px_rgba(20,18,25,0.16)] border border-[#eedbe6]">
              <div className="aspect-video w-full">
                <iframe
                  key={video.id}
                  src={`https://www.youtube.com/embed/${video.id}?rel=0`}
                  title={video.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            </div>

            {/* Video Title, Stats & Actions Card */}
            <div className="bg-white rounded-3xl border border-[#eedbe6] p-5 sm:p-7 shadow-2xs space-y-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-[#D30915] border border-rose-200 text-[11px] font-black uppercase tracking-wider">
                    <YoutubeIcon className="w-3.5 h-3.5" />
                    <span>{video.isShort ? 'YouTube Short' : 'Full Video'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fffafc] border border-[#f0e2ec] text-[11px] font-bold text-[#55505a]">
                    <Clock className="w-3.5 h-3.5 text-[#8a858f]" />
                    {video.duration}
                  </span>
                </div>

                <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-[#141219] leading-snug tracking-tight">
                  {video.title}
                </h1>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#f3e6ee]">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-semibold text-[#55505a]">
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-[#D30915]" />
                    {formatCompactNumber(video.viewCount)} views
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ThumbsUp className="w-4 h-4 text-[#D30915]" />
                    {formatCompactNumber(video.likeCount)} likes
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#8a858f]" />
                    {formatFullDate(video.publishedAt)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#fff7fa] hover:bg-[#fff1f2] border border-[#e8dfe5] text-xs font-bold text-[#141219] cursor-pointer transition-all"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4 text-[#D30915]" />
                        <span>Share Video</span>
                      </>
                    )}
                  </button>
                  <a
                    href={video.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D30915] hover:bg-[#b50711] text-white text-xs font-black uppercase tracking-wider shadow-sm transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Watch on YouTube</span>
                  </a>
                </div>
              </div>

              {/* Channel Strip */}
              {channel && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-[#fffafc] border border-[#f0e2ec]">
                  <div className="flex items-center gap-3 min-w-0">
                    {channel.thumbnail && (
                      <img
                        src={channel.thumbnail}
                        alt={channel.title}
                        className="w-11 h-11 rounded-full object-cover border border-[#eedbe6] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#141219] truncate">{channel.title}</div>
                      <div className="text-xs text-[#716d77]">
                        {formatCompactNumber(channel.subscriberCount)} subscribers •{' '}
                        {channel.videoCount.toLocaleString()} videos
                      </div>
                    </div>
                  </div>
                  <a
                    href={channel.channelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#141219] hover:bg-[#2a2533] text-white text-xs font-black uppercase tracking-wider shrink-0 transition-all"
                  >
                    <YoutubeIcon className="w-4 h-4 text-[#ff4b55]" />
                    <span>Subscribe</span>
                  </a>
                </div>
              )}
            </div>

            {/* Video Description & Details */}
            <div className="bg-white rounded-3xl border border-[#eedbe6] p-5 sm:p-7 shadow-2xs space-y-4">
              <h2 className="text-base sm:text-lg font-black text-[#141219]">
                Video Description &amp; Details
              </h2>
              {video.description ? (
                <p className="text-sm text-[#4a4550] leading-relaxed whitespace-pre-line break-words">
                  {video.description}
                </p>
              ) : (
                <p className="text-sm text-[#8a858f] italic">
                  No additional description provided for this video.
                </p>
              )}

              {video.tags && video.tags.length > 0 && (
                <div className="pt-4 border-t border-[#f3e6ee]">
                  <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#8a858f] mb-2.5">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Topics &amp; Tags</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {video.tags.map((tag, i) => (
                      <span
                        key={`${tag}-${i}`}
                        className="px-2.5 py-1 rounded-full bg-[#fff7fa] border border-[#f0e2ec] text-xs font-semibold text-[#55505a]"
                      >
                        #{tag.replace(/^#/, '')}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: Related Videos + Store CTA */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Related / Up Next Videos */}
            {sidebarRelated.length > 0 && (
              <div className="bg-white rounded-3xl border border-[#eedbe6] p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black uppercase tracking-wider text-[#141219]">
                    More Videos
                  </h2>
                  <a
                    href="/videos"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate?.('videos');
                    }}
                    className="text-xs font-bold text-[#D30915] hover:underline"
                  >
                    View All
                  </a>
                </div>

                <div className="space-y-3">
                  {sidebarRelated.map((rel) => {
                    const href = getVideoDetailPath(rel);
                    return (
                      <a
                        key={rel.id}
                        href={href}
                        onClick={(e) => {
                          if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                            e.preventDefault();
                            onSelectVideo?.(rel);
                          }
                        }}
                        className="group flex gap-3 p-2 rounded-2xl hover:bg-[#fff7fa] transition-colors"
                      >
                        <div className="relative w-32 sm:w-36 aspect-video rounded-xl overflow-hidden bg-black shrink-0">
                          <img
                            src={rel.thumbnail}
                            alt={rel.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/35 transition-colors">
                            <span className="w-7 h-7 rounded-full bg-[#D30915]/90 text-white flex items-center justify-center shadow">
                              <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                            </span>
                          </div>
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-white text-[10px] font-bold">
                            {rel.duration}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 py-0.5">
                          <h3 className="text-xs sm:text-[13px] font-bold text-[#141219] group-hover:text-[#D30915] line-clamp-2 leading-snug transition-colors">
                            {rel.title}
                          </h3>
                          <div className="text-[11px] text-[#716d77] mt-1.5 flex items-center gap-2">
                            <span>{formatCompactNumber(rel.viewCount)} views</span>
                            <span>•</span>
                            <span>{rel.isShort ? 'Short' : 'Video'}</span>
                          </div>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shop CTA Card */}
            <div className="rounded-3xl bg-gradient-to-br from-[#141219] via-[#24131c] to-[#3a0d17] text-white p-6 space-y-4 shadow-md">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-rose-200 text-[10px] font-black uppercase tracking-wider">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>ILoveSurprises.com</span>
              </div>
              <h3 className="text-lg font-black leading-snug">
                Discover Real Cash &amp; Fine Jewelry Surprises
              </h3>
              <p className="text-xs text-rose-100/80 leading-relaxed">
                Hand-poured soy candles, bath bombs, wax melts, and luxury surprise gifts with authentic prizes hidden inside every item.
              </p>
              <a
                href="/shop"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate?.('shop');
                }}
                className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-[#D30915] hover:bg-[#b50711] text-white text-xs font-black uppercase tracking-wider shadow-lg transition-all"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Shop All Products</span>
              </a>
            </div>
          </aside>
        </div>

        {/* Bottom More Videos Grid */}
        {bottomRelated.length > 0 && (
          <section className="mt-12 pt-10 border-t border-[#f0e2ec]">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-black text-[#141219]">More Videos From Our Channel</h2>
              <a
                href="/videos"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate?.('videos');
                }}
                className="text-xs font-bold text-[#D30915] hover:underline"
              >
                Explore All Videos →
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {bottomRelated.slice(0, 3).map((rel) => {
                const href = getVideoDetailPath(rel);
                return (
                  <a
                    key={`bottom-${rel.id}`}
                    href={href}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                        e.preventDefault();
                        onSelectVideo?.(rel);
                      }
                    }}
                    className="group bg-white rounded-2xl border border-[#eedbe6] hover:border-[#D30915]/40 shadow-2xs hover:shadow-[0_14px_32px_rgba(20,18,25,0.09)] overflow-hidden transition-all flex flex-col"
                  >
                    <div className="relative aspect-video bg-black overflow-hidden">
                      <img
                        src={rel.thumbnail}
                        alt={rel.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="w-11 h-11 rounded-full bg-[#D30915]/90 group-hover:scale-110 text-white flex items-center justify-center shadow-lg transition-transform">
                          <Play className="w-5 h-5 fill-white ml-0.5" />
                        </span>
                      </div>
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/80 text-white text-[11px] font-bold">
                        {rel.duration}
                      </span>
                    </div>
                    <div className="p-4">
                      <h3 className="text-sm font-bold text-[#141219] group-hover:text-[#D30915] line-clamp-2 leading-snug transition-colors">
                        {rel.title}
                      </h3>
                      <div className="text-xs text-[#716d77] mt-2">
                        {formatCompactNumber(rel.viewCount)} views • {formatFullDate(rel.publishedAt)}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
