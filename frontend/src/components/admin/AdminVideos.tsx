import React, { useState, useEffect, useCallback } from 'react';
import {
  RefreshCw,
  Save,
  Eye,
  EyeOff,
  Star,
  ExternalLink,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  Film,
  Users,
  Play,
  Settings2,
  DownloadCloud,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  videoService,
  type AdminVideosOverviewResponse,
  type SyncedYouTubeVideo,
} from '../../services/videoService';

interface AdminVideosProps {
  onShowToast: (message: string, options?: { title?: string; type?: 'success' | 'info' }) => void;
}

const Youtube: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

function formatCompact(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return n.toLocaleString();
}

export const AdminVideos: React.FC<AdminVideosProps> = ({ onShowToast }) => {
  const [overview, setOverview] = useState<AdminVideosOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncingMode, setSyncingMode] = useState<'incremental' | 'full' | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [busyVideoId, setBusyVideoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Editable config state
  const [channelId, setChannelId] = useState('');
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(true);
  const [syncIntervalMinutes, setSyncIntervalMinutes] = useState(30);
  const [pageTitle, setPageTitle] = useState('');
  const [pageSubtitle, setPageSubtitle] = useState('');
  const [configInitialized, setConfigInitialized] = useState(false);

  // Server-side list filter & pagination state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'videos' | 'shorts' | 'hidden'>('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const hydrateFromOverview = useCallback(
    (res: AdminVideosOverviewResponse, forceConfigSync = false) => {
      setOverview(res);
      if (!configInitialized || forceConfigSync) {
        setChannelId(res.config.channelId || '');
        setAutoSyncEnabled(Boolean(res.config.autoSyncEnabled));
        setSyncIntervalMinutes(res.config.syncIntervalMinutes || 30);
        setPageTitle(res.config.pageTitle || '');
        setPageSubtitle(res.config.pageSubtitle || '');
        setConfigInitialized(true);
      }
    },
    [configInitialized]
  );

  const loadOverview = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await videoService.fetchAdminVideos({
          page,
          limit: 25,
          filter: filterType,
          search: debouncedSearch,
        });
        hydrateFromOverview(res);
      } catch (err: any) {
        setError(err?.message || 'Failed to load YouTube videos configuration.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [page, filterType, debouncedSearch, hydrateFromOverview]
  );

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  // Poll every 3 seconds while a background sync is active
  const isBackgroundSyncing = Boolean(overview?.syncProgress?.isSyncing || overview?.isSyncing);
  useEffect(() => {
    if (!isBackgroundSyncing) return;
    const timer = setInterval(() => {
      loadOverview(true);
    }, 3000);
    return () => clearInterval(timer);
  }, [isBackgroundSyncing, loadOverview]);

  const handleSync = async (mode: 'incremental' | 'full') => {
    setSyncingMode(mode);
    setError(null);
    try {
      const result = await videoService.triggerAdminSync(mode);
      hydrateFromOverview(result.data, true);
      onShowToast(
        result.message ||
          (mode === 'full'
            ? 'Full channel sync started in background.'
            : 'Synced latest videos from YouTube.'),
        { title: mode === 'full' ? 'Full Sync Started' : 'YouTube Sync Complete', type: 'success' }
      );
    } catch (err: any) {
      const msg = err?.message || 'YouTube sync failed.';
      setError(msg);
      onShowToast(msg, { title: 'Sync Failed', type: 'info' });
    } finally {
      setSyncingMode(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setError(null);
    try {
      const res = await videoService.updateAdminConfig({
        channelId: channelId.trim(),
        autoSyncEnabled,
        syncIntervalMinutes: Number(syncIntervalMinutes) || 30,
        pageTitle: pageTitle.trim(),
        pageSubtitle: pageSubtitle.trim(),
      });
      hydrateFromOverview(res, true);
      onShowToast('YouTube sync settings saved.', { title: 'Settings Saved', type: 'success' });
    } catch (err: any) {
      const msg = err?.message || 'Failed to save YouTube settings.';
      setError(msg);
      onShowToast(msg, { title: 'Save Failed', type: 'info' });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleHidden = async (video: SyncedYouTubeVideo) => {
    setBusyVideoId(video.id);
    try {
      await videoService.updateVideoVisibility(video.id, { hidden: !video.isHidden });
      await loadOverview(true);
      onShowToast(
        video.isHidden ? 'Video is now visible on /videos.' : 'Video hidden from public /videos page.',
        { title: 'Visibility Updated', type: 'success' }
      );
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to update video visibility.', { title: 'Error', type: 'info' });
    } finally {
      setBusyVideoId(null);
    }
  };

  const handleToggleFeatured = async (video: SyncedYouTubeVideo) => {
    setBusyVideoId(video.id);
    try {
      await videoService.updateVideoVisibility(video.id, { featured: !video.isFeatured });
      await loadOverview(true);
      onShowToast(
        video.isFeatured ? 'Removed featured pin.' : 'Pinned as featured hero video on /videos.',
        { title: 'Featured Video Updated', type: 'success' }
      );
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to update featured video.', { title: 'Error', type: 'info' });
    } finally {
      setBusyVideoId(null);
    }
  };

  const channel = overview?.channel || null;
  const counts = overview?.counts || { total: 0, videos: 0, shorts: 0, hidden: 0 };
  const pagination = overview?.pagination || { page: 1, limit: 25, total: 0, totalPages: 1 };
  const videos = overview?.videos || [];
  const progress = overview?.syncProgress;
  const progressPct =
    progress?.isSyncing && progress.totalChannelVideos > 0
      ? Math.min(100, Math.round((progress.videosProcessed / progress.totalChannelVideos) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-[#eedbe6] p-5 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 text-[#D30915] border border-rose-200 text-[10px] font-black uppercase tracking-wider mb-2">
            <Youtube className="w-3.5 h-3.5" />
            <span>YouTube Auto-Sync Engine</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#141219] tracking-tight">
            YouTube Videos &amp; Channel Sync
          </h2>
          <p className="text-xs sm:text-sm text-[#716d77] mt-1">
            Full channel catalog stored in PostgreSQL with automatic incremental syncing to{' '}
            <code className="text-[#D30915] font-bold">/videos</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/videos"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#fff1f2] border border-[#e8dfe5] text-xs font-bold text-[#141219] transition-all"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View /videos</span>
          </a>
          <button
            type="button"
            disabled={syncingMode !== null || isBackgroundSyncing}
            onClick={() => handleSync('incremental')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#141219] hover:bg-[#2a2533] disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider cursor-pointer transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncingMode === 'incremental' ? 'animate-spin' : ''}`} />
            <span>Sync Latest</span>
          </button>
          <button
            type="button"
            disabled={syncingMode !== null || isBackgroundSyncing}
            onClick={() => handleSync('full')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D30915] hover:bg-[#b50711] disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer transition-all"
          >
            <DownloadCloud className={`w-4 h-4 ${isBackgroundSyncing || syncingMode === 'full' ? 'animate-bounce' : ''}`} />
            <span>{isBackgroundSyncing ? 'Syncing All...' : 'Full Sync All Videos'}</span>
          </button>
        </div>
      </div>

      {/* Live Background Sync Progress Bar */}
      {isBackgroundSyncing && progress && (
        <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/80 border border-rose-200 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#141219]">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[#D30915] animate-spin" />
              <span>
                {progress.mode === 'full' ? 'Full Channel Backfill in Progress' : 'Syncing Latest Videos'} —{' '}
                {progress.videosProcessed.toLocaleString()} videos processed ({progress.pagesFetched} pages)
              </span>
            </div>
            <span className="text-[#D30915] font-black">
              {counts.total.toLocaleString()} saved in database
            </span>
          </div>
          <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-rose-200">
            <div
              className="h-full bg-gradient-to-r from-[#D30915] to-[#f43f5e] transition-all duration-500"
              style={{ width: `${Math.max(4, progressPct)}%` }}
            />
          </div>
        </div>
      )}

      {/* API / Sync Status Alerts */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      {overview?.config.lastSyncError && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Last sync error: {overview.config.lastSyncError}</span>
        </div>
      )}

      {/* Channel & Sync KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#eedbe6] p-4 shadow-2xs flex items-center gap-3.5">
          {channel?.thumbnail ? (
            <img
              src={channel.thumbnail}
              alt={channel.title}
              className="w-12 h-12 rounded-full object-cover border border-[#eedbe6] shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-rose-50 text-[#D30915] flex items-center justify-center shrink-0">
              <Youtube className="w-6 h-6" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#8a858f]">Connected Channel</div>
            <div className="text-sm font-black text-[#141219] truncate">
              {channel?.title || overview?.config.channelId || 'Not synced yet'}
            </div>
            <div className="text-xs text-[#716d77]">
              {channel ? `${formatCompact(channel.subscriberCount)} subscribers` : 'Click Sync Now'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#eedbe6] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[#8a858f] mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Synced in Gallery</span>
            <Film className="w-4 h-4 text-[#D30915]" />
          </div>
          <div className="text-2xl font-black text-[#141219]">{counts.total.toLocaleString()}</div>
          <div className="text-xs text-[#716d77] mt-0.5">
            {counts.videos.toLocaleString()} full • {counts.shorts.toLocaleString()} shorts • {counts.hidden} hidden
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#eedbe6] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[#8a858f] mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Channel Reach</span>
            <Users className="w-4 h-4 text-[#D30915]" />
          </div>
          <div className="text-2xl font-black text-[#141219]">
            {channel ? formatCompact(channel.viewCount) : '—'}
          </div>
          <div className="text-xs text-[#716d77] mt-0.5">
            {channel ? `${channel.videoCount.toLocaleString()} total uploads on YouTube` : 'No channel metrics yet'}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#eedbe6] p-4 shadow-2xs">
          <div className="flex items-center justify-between text-[#8a858f] mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Auto-Sync Status</span>
            <Clock className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-center gap-1.5 text-sm font-black text-[#141219] mt-1">
            <CheckCircle2 className={`w-4 h-4 ${autoSyncEnabled ? 'text-emerald-600' : 'text-amber-500'}`} />
            <span>{autoSyncEnabled ? `Every ${syncIntervalMinutes} min` : 'Paused'}</span>
          </div>
          <div className="text-xs text-[#716d77] mt-1 truncate">
            {overview?.config.lastSyncedAt
              ? `Last: ${new Date(overview.config.lastSyncedAt).toLocaleString()}`
              : 'Never synced'}
          </div>
        </div>
      </div>

      {/* Sync & Page Configuration Form */}
      <form
        onSubmit={handleSaveConfig}
        className="bg-white rounded-2xl border border-[#eedbe6] p-5 sm:p-6 shadow-2xs space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#f4e2ed] pb-3">
          <div className="flex items-center gap-2">
            <Settings2 className="w-4 h-4 text-[#D30915]" />
            <h3 className="text-sm font-black uppercase tracking-wider text-[#141219]">
              Sync &amp; Gallery Configuration
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            {overview?.hasApiKey ? 'YouTube API Key Connected' : 'API Key Missing'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#55505a] mb-1.5">YouTube Channel ID</label>
            <input
              type="text"
              value={channelId}
              onChange={(e) => setChannelId(e.target.value)}
              placeholder="UC..."
              className="w-full h-10 px-3.5 rounded-xl bg-[#fffafc] border border-[#e8dfe5] focus:border-[#D30915] text-xs sm:text-sm outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#55505a] mb-1.5">Auto-Sync Interval (minutes)</label>
            <input
              type="number"
              min={5}
              max={1440}
              value={syncIntervalMinutes}
              onChange={(e) => setSyncIntervalMinutes(Number(e.target.value))}
              className="w-full h-10 px-3.5 rounded-xl bg-[#fffafc] border border-[#e8dfe5] focus:border-[#D30915] text-xs sm:text-sm outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#55505a] mb-1.5">Public Page Title</label>
            <input
              type="text"
              value={pageTitle}
              onChange={(e) => setPageTitle(e.target.value)}
              placeholder="Video Gallery & Reveals"
              className="w-full h-10 px-3.5 rounded-xl bg-[#fffafc] border border-[#e8dfe5] focus:border-[#D30915] text-xs sm:text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#55505a] mb-1.5">Public Page Subtitle</label>
            <input
              type="text"
              value={pageSubtitle}
              onChange={(e) => setPageSubtitle(e.target.value)}
              placeholder="Watch our latest YouTube videos..."
              className="w-full h-10 px-3.5 rounded-xl bg-[#fffafc] border border-[#e8dfe5] focus:border-[#D30915] text-xs sm:text-sm outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSyncEnabled}
              onChange={(e) => setAutoSyncEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#D30915] rounded"
            />
            <span className="text-xs sm:text-sm font-bold text-[#141219]">
              Enable automatic background YouTube syncing
            </span>
          </label>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#141219] hover:bg-[#2a2533] disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider cursor-pointer transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingConfig ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </form>

      {/* Synced Videos Manager (Server-Side Paginated) */}
      <div className="bg-white rounded-2xl border border-[#eedbe6] p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All (${counts.total.toLocaleString()})` },
                { id: 'videos', label: `Full Videos (${counts.videos.toLocaleString()})` },
                { id: 'shorts', label: `Shorts (${counts.shorts.toLocaleString()})` },
                { id: 'hidden', label: `Hidden (${counts.hidden.toLocaleString()})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFilterType(f.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  filterType === f.id
                    ? 'bg-[#D30915] text-white'
                    : 'bg-[#fff7fa] text-[#55505a] border border-[#f0e2ec] hover:border-[#D30915]/40'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-[#8a858f] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search all synced videos..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#fffafc] border border-[#e8dfe5] focus:border-[#D30915] text-xs outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-[#716d77]">Loading synced videos...</div>
        ) : videos.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#716d77]">
            No videos found. Click <strong>Full Sync All Videos</strong> to import your channel catalog.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#f0e2ec] text-[11px] font-black uppercase tracking-wider text-[#8a858f]">
                    <th className="py-2.5 pr-4">Video</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Views</th>
                    <th className="py-2.5 px-3">Published</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f6eaf1] text-xs">
                  {videos.map((v) => (
                    <tr key={v.id} className={`hover:bg-[#fffafc] ${v.isHidden ? 'opacity-60' : ''}`}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3 min-w-[260px]">
                          <div className="relative w-20 aspect-video rounded-lg overflow-hidden bg-black shrink-0">
                            <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover" />
                            <span className="absolute bottom-0.5 right-0.5 px-1 bg-black/80 text-white text-[9px] font-bold rounded">
                              {v.duration}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-[#141219] line-clamp-2 leading-snug">{v.title}</div>
                            <div className="text-[11px] text-[#8a858f] mt-0.5 font-mono">{v.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                            v.isShort
                              ? 'bg-rose-50 text-[#D30915] border border-rose-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {v.isShort ? 'Short' : 'Video'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-[#141219]">{formatCompact(v.viewCount)}</td>
                      <td className="py-3 px-3 text-[#716d77] whitespace-nowrap">
                        {new Date(v.publishedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-3">
                        {v.isFeatured ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            Featured
                          </span>
                        ) : v.isHidden ? (
                          <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[10px] font-bold">
                            Hidden
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            Visible
                          </span>
                        )}
                      </td>
                      <td className="py-3 pl-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busyVideoId === v.id}
                            onClick={() => handleToggleFeatured(v)}
                            title={v.isFeatured ? 'Unpin featured' : 'Pin as featured video'}
                            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                              v.isFeatured
                                ? 'bg-amber-50 border-amber-300 text-amber-600'
                                : 'bg-white border-[#e8dfe5] text-[#716d77] hover:text-amber-600 hover:border-amber-300'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${v.isFeatured ? 'fill-amber-500' : ''}`} />
                          </button>
                          <button
                            type="button"
                            disabled={busyVideoId === v.id}
                            onClick={() => handleToggleHidden(v)}
                            title={v.isHidden ? 'Show on /videos' : 'Hide from /videos'}
                            className="p-1.5 rounded-lg bg-white border border-[#e8dfe5] text-[#716d77] hover:text-[#D30915] hover:border-[#D30915]/40 transition-all cursor-pointer"
                          >
                            {v.isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          </button>
                          <a
                            href={v.watchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Watch on YouTube"
                            className="p-1.5 rounded-lg bg-white border border-[#e8dfe5] text-[#716d77] hover:text-[#D30915] hover:border-[#D30915]/40 transition-all"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-[#f0e2ec] text-xs">
                <span className="text-[#716d77]">
                  Page <strong>{pagination.page.toLocaleString()}</strong> of{' '}
                  <strong>{pagination.totalPages.toLocaleString()}</strong> ({pagination.total.toLocaleString()} videos)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#e8dfe5] font-bold disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#e8dfe5] font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
