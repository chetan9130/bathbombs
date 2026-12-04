import { apiClient, ApiError, unwrap, type ApiResponse } from './apiClient';

export interface CouponValidationResult {
  valid: boolean;
  discountPercent?: number;
  discountAmount?: number;
  finalAmount?: number;
  message?: string;
  coupon?: {
    code: string;
    discountType: 'percentage' | 'fixed';
    discountValue: number;
  };
}

interface BackendCouponValidationResponse {
  valid: boolean;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  discountAmount: number;
  minOrderAmount?: number | null;
  description?: string;
}

export const couponService = {
  /**
   * Validates promotional coupon codes against the authoritative backend database.
   */
  async validateCoupon(code: string, orderAmount: number): Promise<CouponValidationResult> {
    const cleanCode = code.trim().toUpperCase();

    if (!cleanCode) {
      return {
        valid: false,
        message: 'Please enter a coupon code.',
      };
    }

    try {
      const response = await apiClient.post<ApiResponse<BackendCouponValidationResponse>>(
        '/api/payments/validate-coupon',
        { code: cleanCode, subtotal: orderAmount }
      );
      const data = unwrap<BackendCouponValidationResponse>(response, '/api/payments/validate-coupon');
      const discountAmount = Number(data.discountAmount || 0);
      const discountPercent =
        data.discountType === 'percentage'
          ? Number(data.discountValue || 0)
          : orderAmount > 0
            ? Math.round((discountAmount / orderAmount) * 100)
            : 0;
      const finalAmount = Math.max(0, Number((orderAmount - discountAmount).toFixed(2)));

      return {
        valid: true,
        discountPercent,
        discountAmount,
        finalAmount,
        coupon: {
          code: data.code,
          discountType: data.discountType,
          discountValue: Number(data.discountValue),
        },
      };
    } catch (error) {
      if (error instanceof ApiError) {
        return {
          valid: false,
          message: error.message || 'Invalid or expired coupon code.',
        };
      }
      return {
        valid: false,
        message: 'Unable to validate coupon code right now. Please try again.',
      };
    }
  },
};
