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

  async getAdminOverview(_req: Request, res: Response, next: NextFunction) {
    try {
      const data = await videoService.getAdminOverview();
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async triggerSync(_req: Request, res: Response, next: NextFunction) {
    try {
      await videoService.syncNow();
      const data = await videoService.getAdminOverview();
      res.status(200).json({
        success: true,
        message: `Synced ${data.videos.length} videos from YouTube successfully.`,
        data,
      });
    } catch (error: any) {
      res.status(502).json({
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
        maxVideos,
        pageTitle,
        pageSubtitle,
        featuredVideoId,
      } = req.body || {};

      const data = await videoService.updateAdminConfig({
        channelId,
        autoSyncEnabled,
        syncIntervalMinutes,
        maxVideos,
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
