import { Request, Response, NextFunction } from 'express';
import { videoService } from '../services/video.service';

export const videoController = {
  async listPublic(req: Request, res: Response, next: NextFunction) {
    try {
      const page = req.query.page ? Number(req.query.page) : 1;
      const limit = req.query.limit ? Number(req.query.limit) : 12;
      const rawType = String(req.query.type || 'all').toLowerCase();
      const type = rawType === 'videos' || rawType === 'shorts' ? rawType : 'all';
      const rawSort = String(req.query.sort || 'newest').toLowerCase();
      const sort = rawSort === 'popular' || rawSort === 'oldest' ? rawSort : 'newest';
      const search = typeof req.query.search === 'string' ? req.query.search : '';

      const data = await videoService.getPublicVideos({ page, limit, type, search, sort });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async getPublicDetail(req: Request, res: Response, next: NextFunction) {
    try {
      const slugOrId = String(req.params.slugOrId || '').trim();
      const data = await videoService.getPublicVideoBySlugOrId(slugOrId);
      if (!data) {
        return res.status(404).json({ success: false, message: 'Video not found.' });
      }
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async getAdminOverview(req: Request, res: Response, next: NextFunction) {
    try {
      const page = req.query.page ? Number(req.query.page) : 1;
      const limit = req.query.limit ? Number(req.query.limit) : 25;
      const rawFilter = String(req.query.filter || 'all').toLowerCase();
      const filter =
        rawFilter === 'videos' || rawFilter === 'shorts' || rawFilter === 'hidden'
          ? rawFilter
          : 'all';
      const search = typeof req.query.search === 'string' ? req.query.search : '';

      const data = await videoService.getAdminOverview({ page, limit, filter, search });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async triggerSync(req: Request, res: Response) {
    try {
      const mode = req.body?.mode === 'full' ? 'full' : 'incremental';

      if (mode === 'full') {
        // Kick off full channel backfill in the background so HTTP never times out
        videoService.syncNow({ mode: 'full' }).catch((err) => {
          console.error('YouTube full backfill failed:', err?.message);
        });
        // Small pause so syncProgress.isSyncing flips to true before returning
        await new Promise((r) => setTimeout(r, 150));
        const data = await videoService.getAdminOverview();
        return res.status(202).json({
          success: true,
          message: 'Full YouTube channel sync started in the background. Progress updates live.',
          data,
        });
      }

      const result = await videoService.syncNow({ mode: 'incremental' });
      const data = await videoService.getAdminOverview();
      return res.status(200).json({
        success: true,
        message: `Synced ${result.syncedCount} latest videos (${data.counts.total.toLocaleString()} total in gallery).`,
        data,
      });
    } catch (error: any) {
      return res.status(502).json({
        success: false,
        message: error?.message || 'Failed to sync videos from YouTube',
      });
    }
  },

  async updateConfig(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        channelId,
        autoSyncEnabled,
        syncIntervalMinutes,
        pageTitle,
        pageSubtitle,
        featuredVideoId,
      } = req.body || {};

      const data = await videoService.updateAdminConfig({
        channelId,
        autoSyncEnabled,
        syncIntervalMinutes,
        pageTitle,
        pageSubtitle,
        featuredVideoId,
      });
      res.status(200).json({
        success: true,
        message: 'YouTube video settings updated.',
        data,
      });
    } catch (error) {
      next(error);
    }
  },

  async updateVideoVisibility(req: Request, res: Response, next: NextFunction) {
    try {
      const videoId = String(req.params.videoId || '').trim();
      if (!videoId) {
        return res.status(400).json({ success: false, message: 'Video ID is required.' });
      }
      const { hidden, featured } = req.body || {};
      const data = await videoService.updateVideoVisibility(videoId, { hidden, featured });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
};
