/**
 * Order service.
 *
 * ## Current status: no backend order endpoint exists
 *
 * The Prisma schema defines `orders`, `order_items`, `order_notes`,
 * `order_fulfillments`, and `payment_transactions`, but the Express API exposes
 * no route that reads or writes any of them. Verified against
 * `ilovesurprises-backend/src/routes/*.ts`.
 *
 * Consequently there is no authoritative order data to show, and this service
 * does not invent any. Previously it:
 *   - seeded `localStorage` with `MOCK_ORDERS` so the store always appeared to
 *     have sales,
 *   - created orders locally with a generated order ID, tracking number, and
 *     "paid" payment summary,
 *   - called `commissionService.processOrderCommissions()` to mint 5-level MLM
 *     commission records in the browser.
 *
 * All of that is removed. Orders are read-only and empty until the backend
 * provides them; commission generation is server-side only.
 */

import type { Order, OrderStatus } from '../types';
import { apiClient, ApiError, unwrap, type ApiResponse } from './apiClient';

export const ORDERS_BACKEND_AVAILABLE = true;

export const ORDERS_UNAVAILABLE_MESSAGE =
  'Order history is currently unavailable. Please try again shortly.';

let cachedOrders: Order[] = [];

const mapBackendOrderStatus = (raw?: string): OrderStatus => {
  const s = (raw || 'processing').toLowerCase();
  if (s === 'delivered') return 'delivered';
  if (s === 'shipped') return 'shipped';
  if (s === 'out_for_delivery') return 'out_for_delivery';
  if (s === 'cancelled' || s === 'canceled') return 'cancelled';
  if (s === 'confirmed' || s === 'pending' || s === 'processing') return 'processing';
  return 'processing';
};

const mapBackendOrderToOrder = (raw: any): Order => {
  const shipping = raw.shippingAddress || raw.shippingAddressSnapshot || {};
  const paymentMethodRaw = String(raw.paymentMethod || 'card').toLowerCase();
  const paymentStatusRaw = String(raw.paymentStatus || 'pending').toLowerCase();
  const isPaid = paymentStatusRaw === 'paid';
  const latestFulfillment = Array.isArray(raw.fulfillments) ? raw.fulfillments[0] : undefined;
  const trackingNumber = raw.trackingNumber || latestFulfillment?.trackingNumber || undefined;
  const deliveryMethodId = shipping.deliveryMethodId === 'express' ? 'express' : 'standard';

  return {
    id: raw.id || raw.orderNumber,
    createdAt: raw.createdAt || new Date().toISOString(),
    items: Array.isArray(raw.items)
      ? raw.items.map((item: any) => ({
          product: {
            id: item.productId || item.id || '',
            slug: item.productId || item.id || '',
            name: item.productName || item.name || 'Surprise Item',
            title: item.productName || item.name || 'Surprise Item',
            price: Number(item.unitPrice ?? item.price ?? 0),
            image: item.imageUrl || item.image || '',
            imageUrl: item.imageUrl || item.image || '',
            category: '',
            description: '',
            rating: 5,
            reviewCount: 0,
            inStock: true,
          } as any,
          quantity: Number(item.quantity || 1),
          selectedRingSize: item.selectedRingSize ? Number(item.selectedRingSize) : undefined,
          selectedSurpriseOption: item.customNote || item.selectedSurpriseOption || undefined,
          unitPrice: Number(item.unitPrice ?? item.price ?? 0),
          totalPrice: Number(item.lineTotal ?? item.totalPrice ?? Number(item.unitPrice || 0) * Number(item.quantity || 1)),
        }))
      : [],
    shippingAddress: {
      fullName: shipping.fullName || raw.customerName || '',
      email: shipping.email || raw.customerEmail || '',
      phone: shipping.phone || '',
      addressLine1: shipping.addressLine1 || '',
      addressLine2: shipping.addressLine2 || undefined,
      city: shipping.city || '',
      state: shipping.state || '',
      zipCode: shipping.zipCode || '',
      country: shipping.country || 'United States',
    },
    deliveryMethod: {
      id: deliveryMethodId,
      name: deliveryMethodId === 'express' ? 'Priority Express Dispatch' : 'Standard Tracked Delivery',
      subtitle: deliveryMethodId === 'express' ? '1-2 Business Days' : '3-5 Business Days',
      price: Number(raw.shippingFee || 0),
      estimatedDeliveryDate: raw.estimatedDeliveryDate || calculateEstimatedDelivery(deliveryMethodId === 'express' ? 2 : 5),
      carrierInfo: latestFulfillment?.carrier || raw.carrier || '',
    },
    paymentSummary: {
      method: paymentMethodRaw === 'cod' ? 'cod' : 'card',
      isPaid,
      transactionId: raw.orderNumber || raw.id || '',
      paidAt: isPaid ? raw.updatedAt || raw.createdAt || '' : '',
      gatewayStatus: isPaid ? 'succeeded' : paymentStatusRaw === 'failed' ? 'failed' : 'pending',
    },
    subtotal: Number(raw.subtotal ?? raw.total ?? 0),
    discount: Number(raw.discountAmount ?? raw.discount ?? 0),
    promoCode: shipping.promoCode || undefined,
    shippingFee: Number(raw.shippingFee ?? 0),
    total: Number(raw.total ?? raw.totalAmount ?? 0),
    status: mapBackendOrderStatus(raw.status),
    estimatedDeliveryDate: raw.estimatedDeliveryDate || calculateEstimatedDelivery(deliveryMethodId === 'express' ? 2 : 5),
    trackingNumber,
    notes: raw.customerNote || raw.notes || undefined,
  };
};

/**
 * Calculates an estimated delivery date, skipping Sundays.
 * Presentation helper only — not an order record.
 */
export function calculateEstimatedDelivery(daysToAdd: number): string {
  const date = new Date();
  let added = 0;
  while (added < daysToAdd) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0) {
      added++;
    }
  }
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export const orderService = {
  ORDERS_BACKEND_AVAILABLE,
  ORDERS_UNAVAILABLE_MESSAGE,

  clearCachedOrders(): void {
    cachedOrders = [];
  },

  /**
   * Customer order history backed by `GET /api/orders`.
   */
  async fetchOrders(): Promise<Order[]> {
    try {
      const response = await apiClient.get<ApiResponse<{ orders: any[] }>>('/api/orders?limit=50');
      const data = unwrap<{ orders: any[] }>(response, '/api/orders');
      const rawOrders = Array.isArray(data?.orders) ? data.orders : [];
      cachedOrders = rawOrders.map(mapBackendOrderToOrder);
      return cachedOrders;
    } catch {
      cachedOrders = [];
      return [];
    }
  },

  /**
   * Synchronous accessor returning the latest fetched customer orders from memory.
   */
  getOrders(): Order[] {
    return cachedOrders;
  },

  /**
   * Single order lookup from the in-memory cache.
   */
  getOrderById(orderId: string): Order | undefined {
    return cachedOrders.find((o) => o.id === orderId || o.paymentSummary.transactionId === orderId);
  },

  /** Async single-order lookup backed by `GET /api/orders/:id`. */
  async fetchOrderById(orderId: string): Promise<Order | null> {
    try {
      const response = await apiClient.get<ApiResponse<{ order: any }>>(
        `/api/orders/${encodeURIComponent(orderId)}`
      );
      const data = unwrap<{ order: any }>(response, `/api/orders/${orderId}`);
      if (!data?.order) return null;
      const mapped = mapBackendOrderToOrder(data.order);
      cachedOrders = [mapped, ...cachedOrders.filter((o) => o.id !== mapped.id)];
      return mapped;
    } catch {
      return null;
    }
  },

  /**
   * Order creation goes through `paymentService.initiatePayment()` -> `POST /api/payments/checkout`.
   */
  async createOrder(): Promise<never> {
    throw new ApiError(
      'Orders cannot be created directly because there is no order endpoint for local creation; use checkout (/api/payments/checkout) instead.',
      501,
      'http',
      { endpoint: '/api/orders', method: 'POST' }
    );
  },

  /**
   * Customer order cancellation backed by `POST /api/orders/:id/cancel`.
   */
  async cancelOrder(orderId: string, _reason?: string): Promise<Order | null> {
    const response = await apiClient.post<ApiResponse<{ order: any }>>(
      `/api/orders/${encodeURIComponent(orderId)}/cancel`,
      {}
    );
    const data = unwrap<{ order: any }>(response, `/api/orders/${orderId}/cancel`);
    if (!data?.order) return null;
    const mapped = mapBackendOrderToOrder(data.order);
    cachedOrders = cachedOrders.map((o) => (o.id === mapped.id ? mapped : o));
    return mapped;
  },

  /**
   * Order status changes are an administrative, server-side operation (`adminService.updateOrderStatus`).
   */
  async updateOrderStatus(
    _orderId: string,
    _status: OrderStatus
  ): Promise<Order | undefined> {
    throw new ApiError(
      'Order status cannot be changed locally because there is no order endpoint for customer status updates; administrators use /api/admin/orders/:id.',
      501,
      'http',
      { endpoint: '/api/admin/orders/:id', method: 'PATCH' }
    );
  },
};
