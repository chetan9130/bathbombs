import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export interface AdminReviewListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | 'approved' | 'pending';
  rating?: number;
  categoryId?: string;
  isVerified?: boolean;
  type?: 'all' | 'synthetic' | 'genuine';
  sortBy?: 'createdAt' | 'rating' | 'productName';
  sortOrder?: 'asc' | 'desc';
}

export interface AdminReviewItem {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  categoryName: string;
  userId: string;
  reviewerName: string;
  reviewerEmail: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  isSynthetic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReviewStats {
  totalReviews: number;
  approvedReviews: number;
  pendingReviews: number;
  averageRating: number;
  verifiedReviews: number;
  syntheticReviews: number;
  breakdown: Record<number, number>;
}

export const isSyntheticEmailOrId = (email: string | null | undefined, userId: string): boolean => {
  if (userId.startsWith('usr-synth-')) return true;
  if (!email) return false;
  const e = email.toLowerCase();
  return e.endsWith('@reviews.internal') || e.includes('synthetic') || e.endsWith('@ilovesurprises.local');
};

export const listAdminReviews = async (query: AdminReviewListQuery): Promise<{
  reviews: AdminReviewItem[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}> => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
  const skip = (page - 1) * limit;

  const whereConditions: Prisma.product_reviewsWhereInput[] = [];

  // Approval status filter
  if (query.status === 'approved') {
    whereConditions.push({ isApproved: true });
  } else if (query.status === 'pending') {
    whereConditions.push({ isApproved: false });
  }

  // Rating filter
  if (query.rating && query.rating >= 1 && query.rating <= 5) {
    whereConditions.push({ rating: Number(query.rating) });
  }

  // Verified purchase filter
  if (query.isVerified !== undefined) {
    whereConditions.push({ isVerifiedPurchase: Boolean(query.isVerified) });
  }

  // Synthetic vs Genuine filter
  if (query.type === 'synthetic') {
    whereConditions.push({
      OR: [
        { userId: { startsWith: 'usr-synth-' } },
        { users: { email: { contains: 'reviews.internal', mode: 'insensitive' } } },
        { users: { email: { contains: 'synthetic', mode: 'insensitive' } } },
      ],
    });
  } else if (query.type === 'genuine') {
    whereConditions.push({
      AND: [
        { NOT: { userId: { startsWith: 'usr-synth-' } } },
        { NOT: { users: { email: { contains: 'reviews.internal', mode: 'insensitive' } } } },
        { NOT: { users: { email: { contains: 'synthetic', mode: 'insensitive' } } } },
      ],
    });
  }

  // Category filter
  if (query.categoryId) {
    whereConditions.push({
      products: {
        OR: [
          { categoryId: query.categoryId },
          { categories: { slug: query.categoryId } },
          { categories: { name: { contains: query.categoryId, mode: 'insensitive' } } },
        ],
      },
    });
  }

  // Search filter (product name, reviewer name, title, comment)
  if (query.search && query.search.trim()) {
    const s = query.search.trim();
    whereConditions.push({
      OR: [
        { products: { name: { contains: s, mode: 'insensitive' } } },
        { products: { slug: { contains: s, mode: 'insensitive' } } },
        { users: { firstName: { contains: s, mode: 'insensitive' } } },
        { users: { lastName: { contains: s, mode: 'insensitive' } } },
        { users: { email: { contains: s, mode: 'insensitive' } } },
        { title: { contains: s, mode: 'insensitive' } },
        { comment: { contains: s, mode: 'insensitive' } },
      ],
    });
  }

  const where: Prisma.product_reviewsWhereInput =
    whereConditions.length > 0 ? { AND: whereConditions } : {};

  // Sort order
  let orderBy: Prisma.product_reviewsOrderByWithRelationInput = { createdAt: 'desc' };
  if (query.sortBy === 'rating') {
    orderBy = { rating: query.sortOrder === 'asc' ? 'asc' : 'desc' };
  } else if (query.sortBy === 'createdAt') {
    orderBy = { createdAt: query.sortOrder === 'asc' ? 'asc' : 'desc' };
  }

  const [total, rawReviews] = await Promise.all([
    prisma.product_reviews.count({ where }),
    prisma.product_reviews.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        products: {
          select: {
            id: true,
            name: true,
            slug: true,
            badge: true,
            categories: { select: { id: true, name: true, slug: true } },
          },
        },
        users: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    }),
  ]);

  const reviews: AdminReviewItem[] = rawReviews.map((r) => {
    const isSynthetic = isSyntheticEmailOrId(r.users.email, r.userId);
    const fullName = [r.users.firstName, r.users.lastName].filter(Boolean).join(' ') || 'Customer';
    const categoryName = r.products.categories?.name || r.products.badge || 'Candles';

    return {
      id: r.id,
      productId: r.productId,
      productName: r.products.name,
      productSlug: r.products.slug,
      categoryName,
      userId: r.userId,
      reviewerName: fullName,
      reviewerEmail: r.users.email,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      isVerifiedPurchase: r.isVerifiedPurchase,
      isApproved: r.isApproved,
      isSynthetic,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    };
  });

  return {
    reviews,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

export const getAdminReviewStats = async (): Promise<AdminReviewStats> => {
  const [totalReviews, approvedReviews, pendingReviews, verifiedReviews, syntheticCount, ratingAgg, breakdownRaw] =
    await Promise.all([
      prisma.product_reviews.count(),
      prisma.product_reviews.count({ where: { isApproved: true } }),
      prisma.product_reviews.count({ where: { isApproved: false } }),
      prisma.product_reviews.count({ where: { isVerifiedPurchase: true } }),
      prisma.product_reviews.count({
        where: {
          OR: [
            { userId: { startsWith: 'usr-synth-' } },
            { users: { email: { contains: 'reviews.internal', mode: 'insensitive' } } },
            { users: { email: { contains: 'synthetic', mode: 'insensitive' } } },
          ],
        },
      }),
      prisma.product_reviews.aggregate({
        _avg: { rating: true },
      }),
      prisma.product_reviews.groupBy({
        by: ['rating'],
        _count: { _all: true },
      }),
    ]);

  const breakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  breakdownRaw.forEach((b) => {
    if (b.rating >= 1 && b.rating <= 5) {
      breakdown[b.rating] = b._count._all;
    }
  });

  return {
    totalReviews,
    approvedReviews,
    pendingReviews,
    averageRating: ratingAgg._avg.rating ? Number(ratingAgg._avg.rating.toFixed(1)) : 0,
    verifiedReviews,
    syntheticReviews: syntheticCount,
    breakdown,
  };
};

export const getAdminReviewById = async (id: string): Promise<AdminReviewItem> => {
  const r = await prisma.product_reviews.findUniqueOrThrow({
    where: { id },
    include: {
      products: {
        select: {
          id: true,
          name: true,
          slug: true,
          badge: true,
          categories: { select: { id: true, name: true, slug: true } },
        },
      },
      users: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  });

  const isSynthetic = isSyntheticEmailOrId(r.users.email, r.userId);
  const fullName = [r.users.firstName, r.users.lastName].filter(Boolean).join(' ') || 'Customer';
  const categoryName = r.products.categories?.name || r.products.badge || 'Candles';

  return {
    id: r.id,
    productId: r.productId,
    productName: r.products.name,
    productSlug: r.products.slug,
    categoryName,
    userId: r.userId,
    reviewerName: fullName,
    reviewerEmail: r.users.email,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    isVerifiedPurchase: r.isVerifiedPurchase,
    isApproved: r.isApproved,
    isSynthetic,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  };
};

export const updateAdminReviewApproval = async (
  id: string,
  isApproved: boolean
): Promise<{ id: string; isApproved: boolean }> => {
  const updated = await prisma.product_reviews.update({
    where: { id },
    data: {
      isApproved,
      updatedAt: new Date(),
    },
    select: { id: true, isApproved: true },
  });

  return updated;
};

export const updateAdminReview = async (
  id: string,
  data: {
    title?: string;
    comment?: string;
    rating?: number;
    isApproved?: boolean;
  }
): Promise<AdminReviewItem> => {
  const updateData: Prisma.product_reviewsUpdateInput = {
    updatedAt: new Date(),
  };

  if (data.title !== undefined) updateData.title = data.title;
  if (data.comment !== undefined) updateData.comment = data.comment;
  if (data.rating !== undefined && data.rating >= 1 && data.rating <= 5) {
    updateData.rating = Number(data.rating);
  }
  if (data.isApproved !== undefined) updateData.isApproved = Boolean(data.isApproved);

  await prisma.product_reviews.update({
    where: { id },
    data: updateData,
  });

  return getAdminReviewById(id);
};

export const deleteAdminReview = async (id: string): Promise<{ success: boolean; id: string }> => {
  await prisma.product_reviews.delete({
    where: { id },
  });

  return { success: true, id };
};
