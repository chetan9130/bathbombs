import { Request, Response, NextFunction } from 'express';
import * as adminReviewService from '../services/admin-review.service';

export const listAdminReviews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, search, status, rating, categoryId, isVerified, type, sortBy, sortOrder } = req.query;

    const result = await adminReviewService.listAdminReviews({
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
      search: search ? String(search) : undefined,
      status: status as any,
      rating: rating ? Number(rating) : undefined,
      categoryId: categoryId ? String(categoryId) : undefined,
      isVerified: isVerified !== undefined ? isVerified === 'true' : undefined,
      type: type as any,
      sortBy: sortBy as any,
      sortOrder: sortOrder as any,
    });

    res.status(200).json({
      status: 'success',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminReviewStats = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const stats = await adminReviewService.getAdminReviewStats();
    res.status(200).json({
      status: 'success',
      data: { stats },
    });
  } catch (error) {
    next(error);
  }
};

export const getAdminReviewById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = String(req.params.id);
    const review = await adminReviewService.getAdminReviewById(id);
    res.status(200).json({
      status: 'success',
      data: { review },
    });
  } catch (error) {
    next(error);
  }
};

export const updateAdminReviewApproval = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { isApproved } = req.body;

    if (typeof isApproved !== 'boolean') {
      res.status(400).json({
        status: 'error',
        message: 'Field isApproved (boolean) is required',
      });
      return;
    }

    const updated = await adminReviewService.updateAdminReviewApproval(id, isApproved);
    res.status(200).json({
      status: 'success',
      data: { review: updated },
      message: isApproved ? 'Review approved successfully' : 'Review unapproved/hidden successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const updateAdminReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { title, comment, rating, isApproved } = req.body;

    const review = await adminReviewService.updateAdminReview(id, {
      title,
      comment,
      rating,
      isApproved,
    });

    res.status(200).json({
      status: 'success',
      data: { review },
      message: 'Review updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAdminReview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = String(req.params.id);
    const result = await adminReviewService.deleteAdminReview(id);
    res.status(200).json({
      status: 'success',
      data: result,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

export const adminReviewController = {
  listAdminReviews,
  getAdminReviewStats,
  getAdminReviewById,
  updateAdminReviewApproval,
  updateAdminReview,
  deleteAdminReview,
};
