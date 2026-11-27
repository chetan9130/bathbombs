import React, { useState, useEffect, useCallback } from 'react';
import {
  Star,
  Search,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  X,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { adminService } from '../../services/adminService';

interface AdminReviewsProps {
  onShowToast: (message: string, options?: { title?: string; type?: 'success' | 'info' }) => void;
}

export interface ReviewItem {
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

export interface ReviewStats {
  totalReviews: number;
  approvedReviews: number;
  pendingReviews: number;
  averageRating: number;
  verifiedReviews: number;
  syntheticReviews: number;
  breakdown: Record<number, number>;
}

export const AdminReviews: React.FC<AdminReviewsProps> = ({ onShowToast }) => {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'approved' | 'pending'>('all');
  const [ratingFilter, setRatingFilter] = useState<number | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'genuine' | 'synthetic'>('all');
  const [verifiedFilter, setVerifiedFilter] = useState<'all' | 'verified' | 'unverified'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage] = useState(15);

  // Modal States
  const [selectedReview, setSelectedReview] = useState<ReviewItem | null>(null);
  const [editingReview, setEditingReview] = useState<ReviewItem | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Form Fields
  const [editTitle, setEditTitle] = useState('');
  const [editComment, setEditComment] = useState('');
  const [editRating, setEditRating] = useState(5);
  const [editIsApproved, setEditIsApproved] = useState(true);

  // Fetch reviews & stats
  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [reviewsRes, statsRes] = await Promise.all([
        adminService.fetchAdminReviews({
          page: currentPage,
          limit: itemsPerPage,
          search: searchQuery.trim() || undefined,
          status: statusFilter,
          rating: ratingFilter === 'all' ? undefined : Number(ratingFilter),
          type: typeFilter,
          isVerified: verifiedFilter === 'all' ? undefined : verifiedFilter === 'verified',
        }),
        adminService.fetchAdminReviewStats().catch(() => null),
      ]);

      setReviews(reviewsRes.reviews || []);
      setTotalPages(reviewsRes.pagination?.totalPages || 1);
      setTotalItems(reviewsRes.pagination?.total || 0);
      if (statsRes) {
        setStats(statsRes);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load reviews.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, itemsPerPage, searchQuery, statusFilter, ratingFilter, typeFilter, verifiedFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle Toggle Approval
  const handleToggleApproval = async (review: ReviewItem) => {
    const nextState = !review.isApproved;
    try {
      await adminService.updateAdminReviewApproval(review.id, nextState);
      onShowToast(nextState ? 'Review approved for public display' : 'Review unapproved and hidden from storefront', {
        type: 'success',
        title: 'Review Moderated',
      });
      loadData();
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to update approval status', { title: 'Error' });
    }
  };

  // Open Edit Modal
  const openEditModal = (review: ReviewItem) => {
    setEditingReview(review);
    setEditTitle(review.title || '');
    setEditComment(review.comment);
    setEditRating(review.rating);
    setEditIsApproved(review.isApproved);
  };

  // Handle Save Edit
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReview) return;
    setIsSubmitting(true);
    try {
      await adminService.updateAdminReview(editingReview.id, {
        title: editTitle.trim(),
        comment: editComment.trim(),
        rating: editRating,
        isApproved: editIsApproved,
      });
      onShowToast('Review details saved successfully', { type: 'success', title: 'Review Updated' });
      setEditingReview(null);
      loadData();
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to update review', { title: 'Error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Review
  const handleDelete = async () => {
    if (!deletingReviewId) return;
    setIsSubmitting(true);
    try {
      await adminService.deleteAdminReview(deletingReviewId);
      onShowToast('Review permanently deleted from database', { type: 'success', title: 'Review Deleted' });
      setDeletingReviewId(null);
      loadData();
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to delete review', { title: 'Error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#141219] tracking-tight">
            Product Reviews Moderation
          </h1>
          <p className="text-xs sm:text-sm text-[#716d77] mt-1">
            Manage customer feedback, audit synthetic reviews, and control storefront ratings.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-[#eedbe6] text-xs font-bold text-[#141219] hover:bg-[#fff5f8] transition-colors shadow-2xs self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-[#D30915]' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* ── STATS CARDS ── */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#eedbe6] shadow-2xs">
            <div className="flex items-center justify-between text-[#716d77] text-xs font-bold uppercase tracking-wider mb-2">
              <span>Total Reviews</span>
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#141219]">{stats.totalReviews.toLocaleString()}</div>
            <div className="text-[11px] text-[#716d77] mt-1 font-medium">
              Average Rating: <strong className="text-amber-600 font-bold">{stats.averageRating} ★</strong>
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#eedbe6] shadow-2xs">
            <div className="flex items-center justify-between text-[#716d77] text-xs font-bold uppercase tracking-wider mb-2">
              <span>Approved (Live)</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-700">{stats.approvedReviews.toLocaleString()}</div>
            <div className="text-[11px] text-[#716d77] mt-1 font-medium">
              Visible on storefront PDPs
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#eedbe6] shadow-2xs">
            <div className="flex items-center justify-between text-[#716d77] text-xs font-bold uppercase tracking-wider mb-2">
              <span>Pending Moderation</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-amber-700">{stats.pendingReviews.toLocaleString()}</div>
            <div className="text-[11px] text-[#716d77] mt-1 font-medium">
              Awaiting admin approval
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#eedbe6] shadow-2xs">
            <div className="flex items-center justify-between text-[#716d77] text-xs font-bold uppercase tracking-wider mb-2">
              <span>Synthetic vs Real</span>
              <Sparkles className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#141219]">{stats.syntheticReviews.toLocaleString()}</div>
            <div className="text-[11px] text-[#716d77] mt-1 font-medium">
              Synthetic test records ({stats.verifiedReviews} verified purchases)
            </div>
          </div>
        </div>
      )}

      {/* ── FILTER BAR ── */}
      <div className="p-4 rounded-2xl bg-white border border-[#eedbe6] shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8a858f]" />
            <input
              type="text"
              placeholder="Search by product, reviewer, title, or comment..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-xs sm:text-sm text-[#141219] placeholder-[#8a858f] focus:outline-hidden focus:border-[#D30915] focus:bg-white transition-colors"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as any);
              setCurrentPage(1);
            }}
            className="px-3.5 py-2.5 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-xs font-bold text-[#141219] focus:outline-hidden focus:border-[#D30915]"
          >
            <option value="all">All Approval Status</option>
            <option value="approved">Approved (Live)</option>
            <option value="pending">Pending / Hidden</option>
          </select>

          {/* Rating Filter */}
          <select
            value={ratingFilter}
            onChange={(e) => {
              setRatingFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
              setCurrentPage(1);
            }}
            className="px-3.5 py-2.5 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-xs font-bold text-[#141219] focus:outline-hidden focus:border-[#D30915]"
          >
            <option value="all">All Ratings (1-5★)</option>
            <option value="5">5 Stars Only</option>
            <option value="4">4 Stars Only</option>
            <option value="3">3 Stars Only</option>
            <option value="2">2 Stars Only</option>
            <option value="1">1 Star Only</option>
          </select>

          {/* Type Filter (Genuine vs Synthetic) */}
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as any);
              setCurrentPage(1);
            }}
            className="px-3.5 py-2.5 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-xs font-bold text-[#141219] focus:outline-hidden focus:border-[#D30915]"
          >
            <option value="all">All Review Types</option>
            <option value="genuine">Genuine Customers Only</option>
            <option value="synthetic">Synthetic Test Reviews</option>
          </select>

          {/* Verified Filter */}
          <select
            value={verifiedFilter}
            onChange={(e) => {
              setVerifiedFilter(e.target.value as any);
              setCurrentPage(1);
            }}
            className="px-3.5 py-2.5 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-xs font-bold text-[#141219] focus:outline-hidden focus:border-[#D30915]"
          >
            <option value="all">All Purchase Types</option>
            <option value="verified">Verified Purchases Only</option>
            <option value="unverified">Unverified Purchases</option>
          </select>
        </div>
      </div>

      {/* ── REVIEWS TABLE ── */}
      <div className="bg-white rounded-2xl border border-[#eedbe6] shadow-2xs overflow-hidden">
        {error ? (
          <div className="p-8 text-center text-sm text-rose-700 bg-rose-50 flex items-center justify-center gap-2">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : isLoading ? (
          <div className="p-12 text-center text-[#716d77] space-y-3">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#D30915]" />
            <p className="text-xs font-bold uppercase tracking-wider">Loading reviews from PostgreSQL...</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-12 text-center text-[#716d77] space-y-2">
            <Star className="w-10 h-10 mx-auto text-gray-300" />
            <h3 className="text-base font-bold text-[#141219]">No Reviews Found</h3>
            <p className="text-xs max-w-sm mx-auto">
              No product reviews matched your filter criteria. Try adjusting your search query or status filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#faf7f9] border-b border-[#eedbe6] text-[11px] font-black text-[#716d77] uppercase tracking-wider">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Reviewer</th>
                  <th className="py-3 px-4">Rating</th>
                  <th className="py-3 px-4">Review Content</th>
                  <th className="py-3 px-4">Badges</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2e6ee] text-xs">
                {reviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-[#fff9fb] transition-colors">
                    {/* Product Column */}
                    <td className="py-3.5 px-4 min-w-[200px] max-w-[240px]">
                      <div className="font-bold text-[#141219] truncate" title={rev.productName}>
                        {rev.productName}
                      </div>
                      <div className="text-[10px] text-[#716d77] truncate mt-0.5">
                        {rev.categoryName} • ID: {rev.productId.slice(0, 10)}...
                      </div>
                    </td>

                    {/* Reviewer Column */}
                    <td className="py-3.5 px-4 min-w-[150px]">
                      <div className="font-bold text-[#141219]">{rev.reviewerName}</div>
                      <div className="text-[10px] text-[#716d77] truncate font-mono">
                        {rev.reviewerEmail}
                      </div>
                    </td>

                    {/* Rating Column */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1 text-amber-500 font-bold">
                        <span>{rev.rating}</span>
                        <Star className="w-3.5 h-3.5 fill-current" />
                      </div>
                    </td>

                    {/* Content Column */}
                    <td className="py-3.5 px-4 min-w-[260px] max-w-[320px]">
                      {rev.title && (
                        <div className="font-bold text-[#141219] truncate mb-0.5" title={rev.title}>
                          {rev.title}
                        </div>
                      )}
                      <div className="text-[#55505a] text-[11.5px] line-clamp-2 leading-relaxed" title={rev.comment}>
                        {rev.comment}
                      </div>
                    </td>

                    {/* Badges Column */}
                    <td className="py-3.5 px-4 whitespace-nowrap space-y-1">
                      {rev.isVerifiedPurchase ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="inline-block px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-medium">
                          Unverified
                        </span>
                      )}
                      {rev.isSynthetic && (
                        <span className="inline-flex items-center gap-1 ml-1 px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-bold">
                          <Sparkles className="w-3 h-3" />
                          <span>Synthetic</span>
                        </span>
                      )}
                    </td>

                    {/* Status Column */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {rev.isApproved ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10.5px] font-black">
                          Approved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10.5px] font-black">
                          Hidden
                        </span>
                      )}
                    </td>

                    {/* Date Column */}
                    <td className="py-3.5 px-4 whitespace-nowrap text-[#716d77] font-medium text-[11px]">
                      {rev.createdAt.slice(0, 10)}
                    </td>

                    {/* Actions Column */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {/* View Details */}
                        <button
                          onClick={() => setSelectedReview(rev)}
                          title="View Review Details"
                          className="p-1.5 rounded-lg text-gray-500 hover:text-[#141219] hover:bg-gray-100 transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Toggle Approval */}
                        <button
                          onClick={() => handleToggleApproval(rev)}
                          title={rev.isApproved ? 'Unapprove & Hide from storefront' : 'Approve for public display'}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            rev.isApproved
                              ? 'text-emerald-600 hover:bg-emerald-50'
                              : 'text-amber-600 hover:bg-amber-50'
                          }`}
                        >
                          {rev.isApproved ? <EyeOff className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                        </button>

                        {/* Edit Review */}
                        <button
                          onClick={() => openEditModal(rev)}
                          title="Edit Review"
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        {/* Delete Review */}
                        <button
                          onClick={() => setDeletingReviewId(rev.id)}
                          title="Delete Review"
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── PAGINATION BAR ── */}
        {!isLoading && totalItems > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-[#faf7f9] border-t border-[#eedbe6] text-xs">
            <div className="text-[#716d77]">
              Showing <strong className="text-[#141219]">{reviews.length}</strong> of{' '}
              <strong className="text-[#141219]">{totalItems}</strong> reviews (Page {currentPage} of {totalPages})
            </div>

            <div className="inline-flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || isLoading}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#eedbe6] font-bold text-[#141219] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#fff5f8] transition-colors cursor-pointer"
              >
                Previous
              </button>
              <span className="font-mono text-xs font-bold px-2">{currentPage}</span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages || isLoading}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#eedbe6] font-bold text-[#141219] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#fff5f8] transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── DETAILS MODAL ── */}
      {selectedReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#eedbe6] shadow-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#f2e6ee]">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-current" />
                <h3 className="text-lg font-black text-[#141219]">Review Details</h3>
              </div>
              <button
                onClick={() => setSelectedReview(null)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[#faf7f9] border border-[#f2e6ee]">
                <div>
                  <div className="text-[10px] text-[#716d77] font-bold uppercase tracking-wider">Product</div>
                  <div className="font-bold text-[#141219] text-sm mt-0.5">{selectedReview.productName}</div>
                  <a
                    href={`/products/${selectedReview.productSlug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#D30915] font-bold text-[11px] mt-1 hover:underline"
                  >
                    <span>View on Storefront</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div>
                  <div className="text-[10px] text-[#716d77] font-bold uppercase tracking-wider">Reviewer</div>
                  <div className="font-bold text-[#141219] text-sm mt-0.5">{selectedReview.reviewerName}</div>
                  <div className="text-[11px] text-[#716d77] font-mono mt-0.5">{selectedReview.reviewerEmail}</div>
                </div>
              </div>

              <div>
                <div className="text-[10px] text-[#716d77] font-bold uppercase tracking-wider mb-1">Star Rating</div>
                <div className="flex items-center gap-1 text-amber-500">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${s <= selectedReview.rating ? 'fill-current' : 'text-gray-200'}`}
                    />
                  ))}
                  <span className="font-bold text-sm text-[#141219] ml-1.5">{selectedReview.rating} out of 5 stars</span>
                </div>
              </div>

              {selectedReview.title && (
                <div>
                  <div className="text-[10px] text-[#716d77] font-bold uppercase tracking-wider mb-1">Review Title</div>
                  <div className="font-black text-[#141219] text-sm p-3 rounded-xl bg-gray-50 border border-gray-100">
                    {selectedReview.title}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[10px] text-[#716d77] font-bold uppercase tracking-wider mb-1">Customer Comment</div>
                <div className="text-[#333] text-sm leading-relaxed p-4 rounded-xl bg-gray-50 border border-gray-100 whitespace-pre-wrap">
                  {selectedReview.comment}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 text-[11px]">
                <div>
                  <span className="text-[#716d77]">Approval Status: </span>
                  <strong className={selectedReview.isApproved ? 'text-emerald-700' : 'text-amber-700'}>
                    {selectedReview.isApproved ? 'Approved (Visible)' : 'Hidden / Pending'}
                  </strong>
                </div>
                <div>
                  <span className="text-[#716d77]">Verified Purchase: </span>
                  <strong>{selectedReview.isVerifiedPurchase ? 'Yes (Verified Buyer)' : 'No (Synthetic/Unverified)'}</strong>
                </div>
                <div>
                  <span className="text-[#716d77]">Created Date: </span>
                  <strong>{new Date(selectedReview.createdAt).toLocaleString()}</strong>
                </div>
                <div>
                  <span className="text-[#716d77]">Record ID: </span>
                  <span className="font-mono text-[10px] text-gray-500">{selectedReview.id}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#f2e6ee]">
              <button
                onClick={() => setSelectedReview(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-[#141219]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── EDIT MODAL ── */}
      {editingReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#eedbe6] shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#f2e6ee]">
              <div className="flex items-center gap-2">
                <Pencil className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-black text-[#141219]">Edit Review</h3>
              </div>
              <button
                onClick={() => setEditingReview(null)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-black text-[#141219] uppercase tracking-wider mb-1">
                  Product Name
                </label>
                <div className="p-2.5 rounded-xl bg-gray-100 font-bold text-gray-700">
                  {editingReview.productName}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black text-[#141219] uppercase tracking-wider mb-1">
                  Rating (1 to 5 Stars)
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      type="button"
                      key={s}
                      onClick={() => setEditRating(s)}
                      className={`p-2 rounded-xl border flex items-center gap-1 font-bold ${
                        editRating === s
                          ? 'border-amber-400 bg-amber-50 text-amber-700 shadow-2xs'
                          : 'border-gray-200 bg-white text-gray-500'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${editRating >= s ? 'text-amber-500 fill-current' : 'text-gray-300'}`} />
                      <span>{s}★</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black text-[#141219] uppercase tracking-wider mb-1">
                  Review Title
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Enter headline..."
                  className="w-full p-2.5 rounded-xl border border-[#eedbe6] text-xs font-bold text-[#141219] focus:outline-hidden focus:border-[#D30915]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black text-[#141219] uppercase tracking-wider mb-1">
                  Customer Comment
                </label>
                <textarea
                  rows={4}
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                  required
                  placeholder="Review comment..."
                  className="w-full p-3 rounded-xl border border-[#eedbe6] text-xs text-[#333] focus:outline-hidden focus:border-[#D30915]"
                />
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#faf7f9] border border-[#f2e6ee]">
                <input
                  type="checkbox"
                  id="editIsApproved"
                  checked={editIsApproved}
                  onChange={(e) => setEditIsApproved(e.target.checked)}
                  className="w-4 h-4 accent-[#D30915] rounded cursor-pointer"
                />
                <label htmlFor="editIsApproved" className="font-bold text-[#141219] cursor-pointer">
                  Approved for Public Display (Visible on Product Page)
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#f2e6ee]">
                <button
                  type="button"
                  onClick={() => setEditingReview(null)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-[#141219]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#D30915] hover:bg-[#b00711] text-xs font-black text-white shadow-xs"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE CONFIRMATION MODAL ── */}
      {deletingReviewId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-[#eedbe6] shadow-2xl max-w-sm w-full p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-black text-[#141219]">Delete Review?</h3>
              <p className="text-xs text-[#716d77] mt-1">
                Are you sure you want to permanently delete this review from the PostgreSQL database? This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingReviewId(null)}
                disabled={isSubmitting}
                className="flex-1 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-bold text-[#141219]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isSubmitting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-black text-white shadow-xs"
              >
                {isSubmitting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
