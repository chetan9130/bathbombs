import type { Review } from '../types';
import { apiClient, type ApiResponse } from './apiClient';

interface ApiReview {
  id: string;
  productId: string;
  author: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  verified: boolean;
  productName: string;
}

interface ReviewListResponse {
  reviews: ApiReview[];
  pagination?: { total: number; page: number; limit: number; totalPages: number };
  stats?: { averageRating: number; totalReviews: number; breakdown: Record<number, number> };
}

function toReview(review: ApiReview): Review {
  return {
    ...review,
    date: review.date.slice(0, 10),
  };
}

function reviewStats(reviews: Review[]) {
  const breakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((review) => {
    const rating = Math.min(5, Math.max(1, Math.round(review.rating)));
    breakdown[rating] += 1;
  });

  return {
    averageRating: reviews.length
      ? Number((reviews.reduce((total, review) => total + review.rating, 0) / reviews.length).toFixed(1))
      : 0,
    totalReviews: reviews.length,
    breakdown,
  };
}

export const reviewService = {
  async getProductReviews(
    productId: string,
    page = 1,
    limit = 10
  ): Promise<{
    reviews: Review[];
    stats: { averageRating: number; totalReviews: number; breakdown: Record<number, number> };
    pagination?: { total: number; page: number; limit: number; totalPages: number };
  }> {
    const response = await apiClient.get<ApiResponse<ReviewListResponse>>(
      `/api/products/${encodeURIComponent(productId)}/reviews?page=${page}&limit=${limit}`
    );
    const rawReviews = response.data?.reviews;
    if (!Array.isArray(rawReviews)) {
      throw new Error('The reviews service returned an invalid response.');
    }
    const reviews = rawReviews.map(toReview);
    const stats = response.data?.stats || reviewStats(reviews);
    return {
      reviews,
      stats,
      pagination: response.data?.pagination,
    };
  },

  async getRecentReviews(limit = 12): Promise<Review[]> {
    const response = await apiClient.get<ApiResponse<ReviewListResponse>>(
      `/api/products/reviews?limit=${encodeURIComponent(String(limit))}`
    );
    const rawReviews = response.data?.reviews;
    if (!Array.isArray(rawReviews)) {
      throw new Error('The reviews service returned an invalid response.');
    }
    return rawReviews.map(toReview);
  },

  async createReview(data: {
    productId: string;
    rating: number;
    title: string;
    comment: string;
  }): Promise<Review> {
    const response = await apiClient.post<ApiResponse<{ review: ApiReview }>>(
      `/api/products/${encodeURIComponent(data.productId)}/reviews`,
      {
        rating: data.rating,
        title: data.title,
        comment: data.comment,
      }
    );
    const review = response.data?.review;
    if (!review) {
      throw new Error('The review could not be saved. Please try again.');
    }
    return toReview(review);
  },
};
