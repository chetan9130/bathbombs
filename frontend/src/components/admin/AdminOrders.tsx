import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  RotateCcw,
  X,
  ExternalLink,
  CreditCard,
  Banknote,
  Trash2,
} from 'lucide-react';
import type { AdminOrderItem, AdminRefundRecord } from '../../types/admin';
import { adminService } from '../../services/adminService';

interface AdminOrdersProps {
  orders: AdminOrderItem[];
  onProcessRefund?: (refund: Omit<AdminRefundRecord, 'id' | 'requestedAt' | 'status'>) => void;
  onShowToast: (message: string, options?: { title?: string; type?: 'success' | 'info' }) => void;
}

export const AdminOrders: React.FC<AdminOrdersProps> = ({
  orders,
  onProcessRefund,
  onShowToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'processing' | 'shipped' | 'delivered' | 'cancelled'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'refunded' | 'pending'>('all');
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderItem | null>(null);

  // Status & payment update simulation state
  const [orderOverrides, setOrderOverrides] = useState<
    Record<string, { status?: AdminOrderItem['status']; tracking?: string; paymentStatus?: string; paymentMethod?: string }>
  >({});
  const [updatingPaymentOrderId, setUpdatingPaymentOrderId] = useState<string | null>(null);
  const [deletedOrderIds, setDeletedOrderIds] = useState<string[]>([]);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);

  // Refund Drawer State
  const [isRefunding, setIsRefunding] = useState(false);
  const [refundReason, setRefundReason] = useState('Customer return requested');
  const [refundAmount, setRefundAmount] = useState('');

  // Shipping Tracking input
  const [trackingNumber, setTrackingNumber] = useState('');
  const [carrier, setCarrier] = useState('USPS');

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => !deletedOrderIds.includes(o.id) && !deletedOrderIds.includes(o.orderNumber))
      .map((o) => {
        const override = orderOverrides[o.id];
        return override ? { ...o, ...override } : o;
      })
      .filter((o) => {
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch =
          !q ||
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerEmail.toLowerCase().includes(q) ||
          (o.itemsSummary && o.itemsSummary.toLowerCase().includes(q));

        const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
        const matchesPayment = paymentFilter === 'all' || o.paymentStatus === paymentFilter;

        return matchesSearch && matchesStatus && matchesPayment;
      });
  }, [orders, deletedOrderIds, searchQuery, statusFilter, paymentFilter, orderOverrides]);

  const handleDeleteOrder = async (order: AdminOrderItem) => {
    if (
      !window.confirm(
        `Permanently delete Order #${order.orderNumber} (${order.customerName})? This cannot be undone.`
      )
    ) {
      return;
    }
    setDeletingOrderId(order.id);
    try {
      await adminService.deleteOrder(order.id);
      setDeletedOrderIds((prev) => [...prev, order.id, order.orderNumber]);
      if (selectedOrder && (selectedOrder.id === order.id || selectedOrder.orderNumber === order.orderNumber)) {
        setSelectedOrder(null);
      }
      onShowToast(`Order #${order.orderNumber} deleted permanently.`, { type: 'success' });
    } catch (err: any) {
      onShowToast(err?.message || `Failed to delete Order #${order.orderNumber}.`, {
        type: 'info',
      });
    } finally {
      setDeletingOrderId(null);
    }
  };

  const handleOpenOrder = async (o: AdminOrderItem) => {
    setSelectedOrder(o);
    setRefundAmount(o.total.toFixed(2));
    const existingTrack = orderOverrides[o.id]?.tracking?.split(': ')[1] || o.trackingNumber || '';
    setTrackingNumber(existingTrack);
    if (o.carrier) setCarrier(o.carrier);
    setIsRefunding(false);

    try {
      const detailed = await adminService.fetchOrderById(o.id);
      if (detailed) {
        setSelectedOrder((prev) => (prev && prev.id === o.id ? { ...prev, ...detailed } : prev));
        if (detailed.trackingNumber) setTrackingNumber(detailed.trackingNumber);
        if (detailed.carrier) setCarrier(detailed.carrier);
      }
    } catch {
      // Retain existing summary if fetch fails
    }
  };

  const handleMarkShipped = async () => {
    if (!selectedOrder) return;
    const track = trackingNumber.trim() || `94001118992231${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      const updated = await adminService.createOrderFulfillment(selectedOrder.id, {
        carrier,
        trackingNumber: track,
        status: 'SHIPPED',
        notes: `Dispatched via ${carrier} Priority Mail`,
      });
      setOrderOverrides((prev) => ({
        ...prev,
        [selectedOrder.id]: {
          ...prev[selectedOrder.id],
          status: 'shipped',
          tracking: `${carrier}: ${track}`,
        },
      }));
      setSelectedOrder((prev) =>
        prev ? { ...prev, ...updated, status: 'shipped', carrier, trackingNumber: track } : null
      );
      onShowToast(`Order #${selectedOrder.orderNumber} marked as Shipped (${carrier}: ${track})`, {
        type: 'success',
      });
    } catch (err: any) {
      onShowToast(err?.message || `Failed to mark Order #${selectedOrder.orderNumber} as Shipped.`, {
        type: 'info',
      });
    }
  };

  const handleMarkDelivered = async () => {
    if (!selectedOrder) return;
    try {
      const updated = await adminService.updateOrderStatus(selectedOrder.id, 'DELIVERED', 'Delivered to customer');
      setOrderOverrides((prev) => ({
        ...prev,
        [selectedOrder.id]: { ...prev[selectedOrder.id], status: 'delivered' },
      }));
      setSelectedOrder((prev) => (prev ? { ...prev, ...updated, status: 'delivered' } : null));
      onShowToast(`Order #${selectedOrder.orderNumber} marked as Delivered`, {
        type: 'success',
      });
    } catch (err: any) {
      onShowToast(err?.message || `Failed to mark Order #${selectedOrder.orderNumber} as Delivered.`, {
        type: 'info',
      });
    }
  };

  const handleUpdatePaymentStatus = async (
    order: AdminOrderItem,
    newPaymentStatus: 'paid' | 'pending' | 'failed',
    newPaymentMethod?: string
  ) => {
    setUpdatingPaymentOrderId(order.id);
    const label =
      newPaymentStatus === 'paid'
        ? 'Payment Successful (Paid)'
        : newPaymentStatus === 'failed'
        ? 'Payment Failed'
        : 'Pending Collection';

    const effectiveMethod = newPaymentMethod || order.paymentMethod;

    try {
      const updated = await adminService.updateOrderPaymentStatus(
        order.id,
        newPaymentStatus,
        undefined,
        newPaymentMethod
      );
      setOrderOverrides((prev) => ({
        ...prev,
        [order.id]: {
          ...prev[order.id],
          paymentStatus: newPaymentStatus,
          paymentMethod: effectiveMethod,
        },
      }));
      setSelectedOrder((prev) =>
        prev && (prev.id === order.id || prev.orderNumber === order.orderNumber)
          ? {
              ...prev,
              ...updated,
              paymentStatus: newPaymentStatus,
              paymentMethod: effectiveMethod,
            }
          : prev
      );
      onShowToast(`Order #${order.orderNumber} payment marked as ${label}`, {
        type: 'success',
      });
    } catch (err: any) {
      onShowToast(err?.message || `Failed to update payment status for Order #${order.orderNumber}.`, {
        type: 'info',
      });
    } finally {
      setUpdatingPaymentOrderId(null);
    }
  };

  const handleExecuteRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;

    const parsedAmount = parseFloat(refundAmount) || selectedOrder.total;

    try {
      await adminService.processOrderRefund(selectedOrder.id, {
        amount: parsedAmount,
        reason: refundReason,
        restockInventory: true,
      });

      if (onProcessRefund) {
        onProcessRefund({
          orderId: selectedOrder.orderNumber,
          customerName: selectedOrder.customerName,
          customerEmail: selectedOrder.customerEmail,
          amount: parsedAmount,
          reason: refundReason,
          restocked: true,
          approvedBy: 'Admin Operations',
        });
      }

      setOrderOverrides((prev) => ({
        ...prev,
        [selectedOrder.id]: { ...prev[selectedOrder.id], paymentStatus: 'refunded' as any },
      }));

      onShowToast(`Refund of $${parsedAmount.toFixed(2)} recorded for Order #${selectedOrder.orderNumber}`, {
        type: 'success',
      });
      setIsRefunding(false);
      setSelectedOrder(null);
    } catch (err: any) {
      onShowToast(
        err?.message || `Failed to process refund for Order #${selectedOrder.orderNumber}.`,
        { type: 'info' }
      );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" />
            <span>Processing</span>
          </span>
        );
      case 'shipped':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
            <Truck className="w-3 h-3 text-blue-600" />
            <span>Shipped</span>
          </span>
        );
      case 'delivered':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Delivered</span>
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" />
            <span>Cancelled</span>
          </span>
        );
      default:
        return (
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-700 capitalize">
            {status}
          </span>
        );
    }
  };

  const getPaymentBadge = (payStatus: string) => {
    switch (payStatus) {
      case 'paid':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Paid</span>
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            <span>Failed</span>
          </span>
        );
      case 'refunded':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
            <span>Refunded</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Pending</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. Header & Summary Bar */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-[#eedbe6] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#D30915]" />
            <h2 className="text-xl font-black text-[#141219] hero-title-font m-0">
              Orders & Fulfillment
            </h2>
            <span className="text-xs font-bold text-[#D30915] bg-[#fff1f2] px-2 py-0.5 rounded-full">
              {orders.length} Recorded Orders
            </span>
          </div>
          <p className="text-xs text-[#716d77] m-0 mt-0.5">
            Track customer transactions, itemized surprise manifests, carrier tracking, and order refunds.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-[#716d77]">
          <span>Order Registry:</span>
          <span className="font-bold text-[#141219] bg-[#faf7f9] border border-[#eedbe6] px-2.5 py-1 rounded-xl">
            Store Orders Connected
          </span>
        </div>
      </div>

      {/* Synchronized Orders & Fulfillment Metrics Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div
          onClick={() => {
            setStatusFilter('all');
            setPaymentFilter('all');
            setSearchQuery('');
          }}
          className="p-3.5 rounded-2xl bg-white border border-[#eedbe6] shadow-xs hover:border-[#D30915] transition-all cursor-pointer group"
        >
          <span className="text-[11px] font-bold text-[#716d77]">Total Orders</span>
          <div className="text-xl font-black text-[#141219] mt-0.5">{orders.length}</div>
          <div className="text-[10px] text-[#716d77] font-medium mt-0.5">All Transactions</div>
        </div>

        <div
          onClick={() => setStatusFilter('processing')}
          className="p-3.5 rounded-2xl bg-white border border-[#eedbe6] shadow-xs hover:border-amber-500 transition-all cursor-pointer group"
        >
          <span className="text-[11px] font-bold text-[#716d77]">Processing</span>
          <div className="text-xl font-black text-amber-600 mt-0.5">
            {orders.filter((o) => o.status === 'processing').length}
          </div>
          <div className="text-[10px] text-amber-700 font-medium mt-0.5">Needs Fulfillment</div>
        </div>

        <div
          onClick={() => setStatusFilter('shipped')}
          className="p-3.5 rounded-2xl bg-white border border-[#eedbe6] shadow-xs hover:border-blue-500 transition-all cursor-pointer group"
        >
          <span className="text-[11px] font-bold text-[#716d77]">Shipped</span>
          <div className="text-xl font-black text-blue-600 mt-0.5">
            {orders.filter((o) => o.status === 'shipped').length}
          </div>
          <div className="text-[10px] text-blue-700 font-medium mt-0.5">In Transit</div>
        </div>

        <div
          onClick={() => setStatusFilter('delivered')}
          className="p-3.5 rounded-2xl bg-white border border-[#eedbe6] shadow-xs hover:border-emerald-500 transition-all cursor-pointer group"
        >
          <span className="text-[11px] font-bold text-[#716d77]">Delivered</span>
          <div className="text-xl font-black text-emerald-700 mt-0.5">
            {orders.filter((o) => o.status === 'delivered').length}
          </div>
          <div className="text-[10px] text-emerald-700 font-bold mt-0.5">Successfully Fulfilled</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-[#eedbe6] shadow-xs col-span-2 sm:col-span-1">
          <span className="text-[11px] font-bold text-[#716d77]">Gross Volume</span>
          <div className="text-xl font-black text-[#141219] mt-0.5">
            ${orders.reduce((acc, o) => acc + (o.total || 0), 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[10px] text-[#716d77] font-medium mt-0.5">Recorded Store Sales</div>
        </div>
      </div>

      {/* 2. Filter & Search Controls */}
      <div className="bg-white p-4 rounded-2xl border border-[#eedbe6] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order #, customer name, email..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-xs text-[#141219] focus:outline-none focus:border-[#D30915]"
          />
          <Search className="w-4 h-4 text-[#8a858f] absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="h-9 px-3 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-xs font-medium text-[#141219]"
          >
            <option value="all">All Shipping Statuses</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as any)}
            className="h-9 px-3 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-xs font-medium text-[#141219]"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="refunded">Refunded</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </div>

      {/* 3. Orders Table or Clean Empty State */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#eedbe6] shadow-xs overflow-hidden">
        {filteredOrders.length === 0 ? (
          <div className="p-12 sm:p-16 text-center space-y-4 max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-[#fff1f2] text-[#D30915] flex items-center justify-center mx-auto border border-[#fecdd3]">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-[#141219]">No Orders Found</h3>
              <p className="text-xs text-[#716d77] leading-relaxed">
                {searchQuery || statusFilter !== 'all' || paymentFilter !== 'all'
                  ? 'No orders match your active filter criteria. Try clearing search terms.'
                  : 'Customer orders from store checkouts will appear here with complete line-item breakdown, shipping addresses, and status controls.'}
              </p>
            </div>
            {(searchQuery || statusFilter !== 'all' || paymentFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setPaymentFilter('all');
                }}
                className="px-4 py-2 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-xs font-bold text-[#D30915] hover:bg-red-50 transition-all cursor-pointer"
              >
                Clear Search & Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full text-left text-xs border-collapse min-w-[850px]">
              <thead className="bg-[#fdf9fb] border-b border-[#eedbe6] text-[10px] font-extrabold uppercase text-[#716d77] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Order ID & Date</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Items Purchased</th>
                  <th className="py-3 px-3">Total ($)</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-3">Fulfillment Status</th>
                  <th className="py-3 px-4 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f5eaf1] font-medium">
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#fffbfd] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-[#141219]">{o.orderNumber}</div>
                      <div className="text-[10px] text-[#716d77] mt-0.5">
                        {new Date(o.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-bold text-[#141219]">{o.customerName}</div>
                      <div className="text-[11px] text-[#716d77] truncate max-w-[180px]">
                        {o.customerEmail}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#141219]">
                        {o.itemCount} {o.itemCount === 1 ? 'item' : 'items'}
                      </div>
                      <div className="text-[10px] text-[#716d77] truncate max-w-[200px]">
                        {o.itemsSummary || 'Surprise Candles & Melts'}
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="font-black text-xs text-[#141219]">${o.total.toFixed(2)}</div>
                    </td>

                    <td className="py-3 px-3">
                      {(() => {
                        const isCod = (o.paymentMethod || '').toUpperCase() === 'COD';
                        const isUpdating = updatingPaymentOrderId === o.id;

                        return (
                          <div className="flex flex-col gap-1 items-start">
                            <div className="flex items-center gap-1.5">
                              {isCod ? (
                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                                  <Banknote className="w-2.5 h-2.5 text-amber-800" />
                                  COD (Postpaid)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                                  <CreditCard className="w-2.5 h-2.5 text-slate-600" />
                                  {o.paymentMethod || 'Stripe'} (Prepaid)
                                </span>
                              )}
                              {getPaymentBadge(o.paymentStatus)}
                            </div>

                            {/* Only COD is editable because it is postpaid; Stripe/online payments are prepaid and automated */}
                            {isCod ? (
                              <div className="relative inline-flex items-center mt-0.5">
                                <select
                                  disabled={isUpdating}
                                  value={o.paymentStatus === 'paid' ? 'paid' : o.paymentStatus === 'failed' ? 'failed' : 'pending'}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    handleUpdatePaymentStatus(o, val as any);
                                  }}
                                  className={`text-[11px] font-bold py-1 px-2 rounded-lg border transition-all cursor-pointer shadow-2xs ${
                                    o.paymentStatus === 'paid'
                                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:border-emerald-500'
                                      : o.paymentStatus === 'failed'
                                      ? 'bg-rose-50 border-rose-300 text-rose-800 hover:border-rose-500'
                                      : 'bg-amber-50/70 border-amber-300 text-amber-900 hover:border-amber-500'
                                  } focus:outline-none focus:ring-1 focus:ring-[#D30915] disabled:opacity-60 disabled:cursor-not-allowed`}
                                  title="Update COD payment collection status"
                                >
                                  <option value="pending">● Payment Pending</option>
                                  <option value="paid">✓ Cash Collected (Paid)</option>
                                  <option value="failed">✕ Payment Failed</option>
                                </select>
                                {isUpdating && (
                                  <span className="ml-1.5 w-3 h-3 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
                                )}
                              </div>
                            ) : (
                              <div className="text-[10px] font-semibold mt-0.5">
                                {o.paymentStatus === 'paid' ? (
                                  <span className="text-emerald-700 flex items-center gap-1">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    Payment Successful
                                  </span>
                                ) : o.paymentStatus === 'failed' ? (
                                  <span className="text-rose-700 flex items-center gap-1">
                                    <XCircle className="w-3 h-3 text-rose-600" />
                                    Payment Failed
                                  </span>
                                ) : o.paymentStatus === 'refunded' ? (
                                  <span className="text-purple-700 flex items-center gap-1">
                                    <RotateCcw className="w-3 h-3 text-purple-600" />
                                    Refunded
                                  </span>
                                ) : (
                                  <span className="text-amber-700 flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-amber-600" />
                                    Payment Pending
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </td>

                    <td className="py-3 px-3">{getStatusBadge(o.status)}</td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <button
                          type="button"
                          onClick={() => handleOpenOrder(o)}
                          className="px-3 py-1 rounded-xl bg-[#faf7f9] border border-[#eedbe6] text-[#141219] hover:text-[#D30915] hover:border-[#D30915] text-xs font-bold transition-all inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingOrderId === o.id}
                          onClick={() => void handleDeleteOrder(o)}
                          title={`Delete Order #${o.orderNumber}`}
                          className="px-2.5 py-1 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 hover:border-rose-300 text-xs font-bold transition-all inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{deletingOrderId === o.id ? '...' : 'Delete'}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. Order Details Modal / Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-2xl sm:rounded-3xl shadow-2xl border border-[#eedbe6] overflow-hidden my-6 animate-in fade-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-[#eedbe6] flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-[#141219] m-0">
                    Order #{selectedOrder.orderNumber}
                  </h3>
                  {getStatusBadge(selectedOrder.status)}
                </div>
                <p className="text-[11px] text-[#716d77] m-0 mt-0.5">
                  Placed on {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 rounded-xl text-[#716d77] hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Customer Info Card */}
              <div className="p-3.5 rounded-xl bg-[#faf7f9] border border-[#eedbe6] space-y-2">
                <span className="text-[11px] font-extrabold uppercase text-[#716d77]">Customer & Shipping</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#141219]">{selectedOrder.customerName}</div>
                    <div className="text-[#716d77]">{selectedOrder.customerEmail}</div>
                  </div>
                  <div>
                    <div className="text-[#716d77]">Shipping Address:</div>
                    <div className="font-medium text-[#141219]">
                      {selectedOrder.shippingAddressSnapshot
                        ? [
                            selectedOrder.shippingAddressSnapshot.addressLine1,
                            selectedOrder.shippingAddressSnapshot.addressLine2,
                            selectedOrder.shippingAddressSnapshot.city,
                            selectedOrder.shippingAddressSnapshot.state,
                            selectedOrder.shippingAddressSnapshot.zipCode,
                            selectedOrder.shippingAddressSnapshot.country,
                          ]
                            .filter(Boolean)
                            .join(', ') || 'Standard Domestic Shipping (USA)'
                        : 'Standard Domestic Shipping (USA)'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Items Manifest */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#141219]">Items Manifest ({selectedOrder.itemCount})</span>
                <div className="p-3 rounded-xl border border-[#eedbe6] bg-white space-y-2">
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    selectedOrder.items.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className="flex items-center justify-between text-xs font-bold pb-2 border-b border-gray-100 last:border-b-0"
                      >
                        <div>
                          <span>
                            {item.quantity > 1 ? `${item.quantity}x ` : ''}
                            {item.productName}
                          </span>
                          {(item.selectedRingSize || item.selectedScent) && (
                            <span className="block text-[10px] text-[#716d77] font-normal">
                              {item.selectedRingSize ? `Size: ${item.selectedRingSize}` : ''}
                              {item.selectedRingSize && item.selectedScent ? ' • ' : ''}
                              {item.selectedScent ? `Scent: ${item.selectedScent}` : ''}
                            </span>
                          )}
                        </div>
                        <span>${(item.lineTotal || (item.unitPrice * item.quantity)).toFixed(2)}</span>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-between text-xs font-bold pb-2 border-b border-gray-100">
                      <span>{selectedOrder.itemsSummary || 'Surprise Candle Item'}</span>
                      <span>${selectedOrder.total.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs text-[#716d77]">
                    <span>Subtotal</span>
                    <span className="font-mono">${(selectedOrder.subtotal ?? selectedOrder.total).toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#716d77]">
                    <span>Shipping</span>
                    <span className="font-mono text-emerald-600 font-bold">
                      {selectedOrder.shippingFee ? `$${selectedOrder.shippingFee.toFixed(2)}` : 'FREE'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm font-black text-[#141219] pt-2 border-t border-gray-100">
                    <span>
                      {selectedOrder.paymentStatus === 'paid'
                        ? 'Total Paid'
                        : (selectedOrder.paymentMethod || '').toUpperCase() === 'COD'
                        ? 'Total Due (COD)'
                        : 'Total Amount'}
                    </span>
                    <span className="text-[#D30915]">${selectedOrder.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Payment Status & Collection Controls */}
              {(() => {
                const isCod = (selectedOrder.paymentMethod || '').toUpperCase() === 'COD';
                const isPaid = selectedOrder.paymentStatus === 'paid';
                const isFailed = selectedOrder.paymentStatus === 'failed';
                const isRefunded = selectedOrder.paymentStatus === 'refunded';

                if (isCod) {
                  return (
                    <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/70 space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-200 text-amber-900 border border-amber-300">
                            <Banknote className="w-3 h-3 text-amber-800" />
                            Cash on Delivery (Postpaid)
                          </span>
                          <span className="text-xs font-bold text-gray-800">Payment Status:</span>
                          {getPaymentBadge(selectedOrder.paymentStatus)}
                        </div>
                        <span className="text-xs font-black text-gray-900">
                          ${selectedOrder.total.toFixed(2)} Total Due
                        </span>
                      </div>

                      <p className="text-[11px] text-[#716d77] m-0">
                        Postpaid order (COD). Confirm payment collection from the customer upon handover or record payment failure:
                      </p>

                      <div className="flex items-center gap-2 flex-wrap pt-1">
                        <button
                          type="button"
                          disabled={updatingPaymentOrderId === selectedOrder.id || isPaid}
                          onClick={() => handleUpdatePaymentStatus(selectedOrder, 'paid')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 disabled:cursor-not-allowed text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{isPaid ? 'Payment Verified (Paid)' : 'Mark Payment Successful (Cash Collected)'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={updatingPaymentOrderId === selectedOrder.id || isFailed}
                          onClick={() => handleUpdatePaymentStatus(selectedOrder, 'failed')}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 disabled:cursor-not-allowed text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Mark Payment Failed</span>
                        </button>

                        {selectedOrder.paymentStatus !== 'pending' && (
                          <button
                            type="button"
                            disabled={updatingPaymentOrderId === selectedOrder.id}
                            onClick={() => handleUpdatePaymentStatus(selectedOrder, 'pending')}
                            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 text-xs font-semibold transition-all cursor-pointer flex items-center gap-1"
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>Reset to Pending</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                // Prepaid / Online (Stripe) - Read-only display of payment success status
                return (
                  <div
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      isPaid
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : isFailed
                        ? 'bg-rose-50/70 border-rose-200'
                        : isRefunded
                        ? 'bg-purple-50/70 border-purple-200'
                        : 'bg-amber-50/60 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white text-slate-800 border border-slate-200 shadow-2xs">
                          <CreditCard className="w-3 h-3 text-slate-600" />
                          Payment: {selectedOrder.paymentMethod || 'Stripe'} (Prepaid)
                        </span>
                        <span className="text-xs font-bold text-gray-800">Payment Status:</span>
                        {getPaymentBadge(selectedOrder.paymentStatus)}
                      </div>
                      <span className="text-xs font-black text-gray-900">
                        ${selectedOrder.total.toFixed(2)} Total
                      </span>
                    </div>

                    <div className="pt-0.5">
                      {isPaid ? (
                        <div className="flex items-center gap-1.5 text-xs text-emerald-800 font-medium">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Payment Successful. Online transaction was processed and verified automatically via Stripe.</span>
                        </div>
                      ) : isFailed ? (
                        <div className="flex items-center gap-1.5 text-xs text-rose-800 font-medium">
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                          <span>Payment Failed. Customer online transaction was declined or not completed in Stripe.</span>
                        </div>
                      ) : isRefunded ? (
                        <div className="flex items-center gap-1.5 text-xs text-purple-800 font-medium">
                          <RotateCcw className="w-4 h-4 text-purple-600 shrink-0" />
                          <span>Payment Refunded. Funds have been returned to the customer.</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-xs text-amber-800 font-medium">
                          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>Payment Pending. Awaiting payment authorization or webhook confirmation from Stripe.</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Status Update & Tracking Section */}
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                <span className="text-xs font-bold text-[#141219]">Fulfillment & Tracking Controls</span>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-white border border-gray-300 text-xs"
                  >
                    <option value="USPS">USPS</option>
                    <option value="UPS">UPS</option>
                    <option value="FedEx">FedEx</option>
                    <option value="DHL">DHL</option>
                  </select>

                  <input
                    type="text"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Tracking number..."
                    className="sm:col-span-2 h-9 px-3 rounded-lg bg-white border border-gray-300 text-xs font-mono"
                  />
                </div>

                {selectedOrder.trackingUrl && (
                  <div className="text-[11px] text-blue-600 flex items-center gap-1 font-medium">
                    <ExternalLink className="w-3 h-3" />
                    <a
                      href={selectedOrder.trackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Carrier Tracking Link ({selectedOrder.carrier || 'Tracking'})
                    </a>
                  </div>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  {selectedOrder.status !== 'shipped' && selectedOrder.status !== 'delivered' && (
                    <button
                      type="button"
                      onClick={handleMarkShipped}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Mark as Shipped</span>
                    </button>
                  )}

                  {selectedOrder.status !== 'delivered' && (
                    <button
                      type="button"
                      onClick={handleMarkDelivered}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark as Delivered</span>
                    </button>
                  )}

                  {selectedOrder.paymentStatus !== 'refunded' && (
                    <button
                      type="button"
                      onClick={() => setIsRefunding(!isRefunding)}
                      className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition-all cursor-pointer flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Issue Refund</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={deletingOrderId === selectedOrder.id}
                    onClick={() => void handleDeleteOrder(selectedOrder)}
                    className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{deletingOrderId === selectedOrder.id ? 'Deleting...' : 'Delete Order'}</span>
                  </button>
                </div>

                {/* Refund Form Drawer */}
                {isRefunding && (
                  <form onSubmit={handleExecuteRefund} className="p-3 bg-rose-50/60 rounded-xl border border-rose-200 space-y-2 animate-in fade-in">
                    <span className="text-xs font-bold text-rose-900">Process Order Refund</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-700 mb-0.5">Refund Amount ($)</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={refundAmount}
                          onChange={(e) => setRefundAmount(e.target.value)}
                          className="w-full h-8 px-2.5 rounded bg-white border border-rose-300 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-700 mb-0.5">Reason</label>
                        <input
                          type="text"
                          value={refundReason}
                          onChange={(e) => setRefundReason(e.target.value)}
                          className="w-full h-8 px-2.5 rounded bg-white border border-rose-300 text-xs"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Confirm Refund
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
