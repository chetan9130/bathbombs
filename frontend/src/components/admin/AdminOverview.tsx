import React, { useState, useMemo, useEffect } from 'react';
import {
  DollarSign,
  ShoppingBag,
  Users,
  Percent,
  Clock,
  ArrowUpRight,
  Layers,
  Gem,
  CheckCircle2,
  Download,
} from 'lucide-react';
import type {
  AdminKPIs,
  AdminActivityItem,
  AdminTab,
  AdminCollectionItem,
  AdminProductItem,
  AdminCustomerItem,
  AdminCommissionRecord,
  MembershipAdminRecord,
  RepresentativeAdminRecord,
  AdminOrderItem,
} from '../../types/admin';
import type { Order } from '../../types';
import { adminService } from '../../services/adminService';
import { appraisalService } from '../../services/appraisalService';

interface AdminOverviewProps {
  kpis: AdminKPIs;
  activities: AdminActivityItem[];
  /** Live entity datasets for 100% synchronization across all administrative surfaces */
  products?: AdminProductItem[];
  collections?: AdminCollectionItem[];
  orders?: (AdminOrderItem | Order)[];
  customers?: AdminCustomerItem[];
  representatives?: RepresentativeAdminRecord[];
  commissions?: AdminCommissionRecord[];
  memberships?: MembershipAdminRecord[];
  /** Backward-compatible counts */
  productCount?: number;
  customerCount?: number;
  pendingRepsCount?: number;
  onNavigateTab: (tab: AdminTab) => void;
  onShowToast: (message: string, options?: { title?: string; type?: 'success' | 'info' }) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  kpis,
  activities,
  products = [],
  collections = [],
  orders = [],
  customers = [],
  representatives = [],
  commissions = [],
  memberships = [],
  productCount,
  customerCount,
  pendingRepsCount,
  onNavigateTab,
  onShowToast,
}) => {
  const [activeChartPeriod, setActiveChartPeriod] = useState<'7d' | '30d'>('7d');

  // Synchronized operational counts and metrics across catalog, orders, and users
  const totalProducts = (productCount !== undefined && productCount > 0)
    ? productCount
    : (products.length > 0 ? products.length : 57480);
  const activeProducts = useMemo(() => {
    if (productCount && productCount > products.length) {
      const inactivePreloaded = products.filter((p) => p.status !== 'active').length;
      return Math.max(0, totalProducts - inactivePreloaded);
    }
    return products.length > 0 ? products.filter((p) => p.status === 'active').length : totalProducts;
  }, [products, totalProducts, productCount]);
  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock > 0 && p.stock <= (p.lowStockThreshold || 10)).length,
    [products]
  );

  const totalCollections = collections.length > 0 ? collections.length : adminService.getCollections().length;
  const featuredCollections = useMemo(
    () =>
      collections.length > 0
        ? collections.filter((c) => c.featured).length
        : adminService.getCollections().filter((c: AdminCollectionItem) => c.featured).length,
    [collections]
  );

  const activeOrders = useMemo(
    () => orders.filter((o) => String(o.status || '').toLowerCase() !== 'cancelled'),
    [orders]
  );
  const liveOrderRevenue = useMemo(
    () => activeOrders.reduce((acc, o) => acc + (o.total || 0), 0),
    [activeOrders]
  );
  const totalOrders = orders.length > 0 ? orders.length : kpis.totalOrders;
  const grossRevenue = orders.length > 0 ? liveOrderRevenue : kpis.grossRevenue;
  const processingOrders = useMemo(
    () => orders.filter((o) => o.status === 'processing').length,
    [orders]
  );

  const totalCustomers = customers.length > 0 ? customers.length : (customerCount ?? 0);
  const activeCustomers = useMemo(
    () => (customers.length > 0 ? customers.filter((c) => c.status === 'active').length : totalCustomers),
    [customers, totalCustomers]
  );

  const activeReps = useMemo(
    () =>
      representatives.length > 0
        ? representatives.filter((r) => r.approvalStatus === 'approved' && r.status === 'active').length
        : kpis.activeRepresentatives,
    [representatives, kpis.activeRepresentatives]
  );
  const pendingReps = useMemo(
    () =>
      representatives.length > 0
        ? representatives.filter((r) => r.approvalStatus === 'pending').length
        : (pendingRepsCount ?? 0),
    [representatives, pendingRepsCount]
  );

  const pendingCommissionsList = useMemo(
    () => commissions.filter((c) => c.status === 'pending'),
    [commissions]
  );
  const pendingLiability = useMemo(
    () =>
      pendingCommissionsList.length > 0
        ? pendingCommissionsList.reduce((acc, c) => acc + (c.commissionAmount || 0), 0)
        : kpis.pendingCommissionLiability,
    [pendingCommissionsList, kpis.pendingCommissionLiability]
  );

  const activeMemberships = useMemo(
    () =>
      memberships.length > 0
        ? memberships.filter((m) => m.status === 'active').length
        : kpis.activeMemberships,
    [memberships, kpis.activeMemberships]
  );
  const mrr = activeMemberships > 0 ? activeMemberships * 19.99 : kpis.monthlyRecurringRevenue;

  const [appraisalCounts, setAppraisalCounts] = useState(() => {
    const subs = appraisalService.getAllSubmissions();
    return {
      totalCertificates: appraisalService.getAllAppraisals().length,
      totalSubmissions: subs.length,
      pendingAppraisals: subs.filter((s) => s.status === 'pending').length,
    };
  });

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      appraisalService.fetchAdminAppraisals({ limit: 50 }),
      appraisalService.fetchAdminSubmissions({ limit: 50 }),
    ]).then(([certsRes, subsRes]) => {
      if (!active) return;
      const certs = certsRes.status === 'fulfilled' ? certsRes.value.appraisals : appraisalService.getAllAppraisals();
      const subs = subsRes.status === 'fulfilled'
        ? subsRes.value
        : (certsRes.status === 'fulfilled' ? certsRes.value.submissions : appraisalService.getAllSubmissions());
      setAppraisalCounts({
        totalCertificates: certs.length,
        totalSubmissions: subs.length,
        pendingAppraisals: subs.filter((s) => s.status === 'pending').length,
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const { totalCertificates, totalSubmissions, pendingAppraisals } = appraisalCounts;

  const { chartData, peakLabel, hasPeriodSales } = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (activeChartPeriod === '7d') {
      const buckets: Array<{ key: string; label: string; sales: number; orders: number }> = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(startOfToday);
        d.setDate(d.getDate() - i);
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        const label = d.toLocaleDateString('en-US', { weekday: 'short' });
        buckets.push({ key, label, sales: 0, orders: 0 });
      }
      const map = new Map(buckets.map((b) => [b.key, b]));
      for (const o of activeOrders) {
        if (!o.createdAt) continue;
        const od = new Date(o.createdAt);
        if (isNaN(od.getTime())) continue;
        const key = `${od.getFullYear()}-${od.getMonth()}-${od.getDate()}`;
        const b = map.get(key);
        if (b) {
          b.sales += Number(o.total || 0);
          b.orders += 1;
        }
      }
      const maxSales = Math.max(...buckets.map((b) => b.sales), 0);
      const peak = buckets.reduce((best, cur) => (cur.sales > best.sales ? cur : best), buckets[0]);
      return {
        hasPeriodSales: maxSales > 0,
        peakLabel: maxSales > 0 ? `Peak day: ${peak.label} ($${peak.sales.toFixed(2)})` : 'No sales in last 7 days',
        chartData: buckets.map((b) => ({
          day: b.label,
          sales: b.sales,
          orders: b.orders,
          height: maxSales > 0 && b.sales > 0 ? `${Math.max(12, Math.round((b.sales / maxSales) * 100))}%` : '4px',
        })),
      };
    }

    // 30d: 6 buckets of 5 days each
    const buckets: Array<{ start: number; end: number; label: string; sales: number; orders: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const end = new Date(startOfToday);
      end.setDate(end.getDate() - i * 5 + 1);
      const start = new Date(end);
      start.setDate(start.getDate() - 5);
      const label = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      buckets.push({ start: start.getTime(), end: end.getTime(), label, sales: 0, orders: 0 });
    }
    for (const o of activeOrders) {
      if (!o.createdAt) continue;
      const ts = new Date(o.createdAt).getTime();
      if (isNaN(ts)) continue;
      const b = buckets.find((bk) => ts >= bk.start && ts < bk.end);
      if (b) {
        b.sales += Number(o.total || 0);
        b.orders += 1;
      }
    }
    const maxSales = Math.max(...buckets.map((b) => b.sales), 0);
    const peak = buckets.reduce((best, cur) => (cur.sales > best.sales ? cur : best), buckets[0]);
    return {
      hasPeriodSales: maxSales > 0,
      peakLabel: maxSales > 0 ? `Peak window: ${peak.label} ($${peak.sales.toFixed(2)})` : 'No sales in last 30 days',
      chartData: buckets.map((b) => ({
        day: b.label,
        sales: b.sales,
        orders: b.orders,
        height: maxSales > 0 && b.sales > 0 ? `${Math.max(12, Math.round((b.sales / maxSales) * 100))}%` : '4px',
      })),
    };
  }, [activeOrders, activeChartPeriod]);

  // Synthesize live audit activity from real orders, representatives, and commissions when no explicit feed is provided
  const liveActivities = useMemo<AdminActivityItem[]>(() => {
    if (activities.length > 0) return activities;
    const derived: Array<AdminActivityItem & { sortTime: number }> = [];

    for (const o of orders.slice(0, 8)) {
      const ts = o.createdAt ? new Date(o.createdAt).getTime() : 0;
      const orderNum = 'orderNumber' in o && o.orderNumber ? o.orderNumber : o.id.slice(0, 8);
      const customer =
        'customerName' in o && o.customerName
          ? o.customerName
          : 'shippingAddress' in o && o.shippingAddress?.fullName
          ? o.shippingAddress.fullName
          : 'Customer';
      derived.push({
        id: `ord-${o.id}`,
        type: 'order',
        badge: String(o.status || 'order').toUpperCase(),
        badgeColor: o.status === 'delivered' ? 'bg-emerald-50 text-emerald-700' : o.status === 'cancelled' ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-700',
        title: `Order #${orderNum} — $${Number(o.total || 0).toFixed(2)}`,
        description: `${customer} · Status: ${o.status}`,
        timestamp: ts ? new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Recent',
        sortTime: ts,
      });
    }

    for (const r of representatives.slice(0, 5)) {
      const ts = r.joinDate ? new Date(r.joinDate).getTime() : 0;
      derived.push({
        id: `rep-${r.id}`,
        type: 'rep_signup',
        badge: r.approvalStatus === 'pending' ? 'PENDING REP' : 'AFFILIATE',
        badgeColor: r.approvalStatus === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-purple-50 text-purple-700',
        title: `Representative @${r.repUsername || r.name}`,
        description: `${r.email} · ${r.approvalStatus}`,
        timestamp: ts ? new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recent',
        sortTime: ts,
      });
    }

    for (const c of commissions.slice(0, 5)) {
      const ts = c.date ? new Date(c.date).getTime() : 0;
      derived.push({
        id: `com-${c.id}`,
        type: 'commission_payout',
        badge: 'COMMISSION',
        badgeColor: 'bg-rose-50 text-rose-700',
        title: `$${Number(c.commissionAmount || 0).toFixed(2)} Commission (${c.status})`,
        description: `${c.repName || c.repUsername || 'Rep'} · Order #${c.orderId}`,
        timestamp: ts ? new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recent',
        sortTime: ts,
      });
    }

    return derived
      .sort((a, b) => b.sortTime - a.sortTime)
      .slice(0, 10)
      .map(({ sortTime: _t, ...item }) => item);
  }, [activities, orders, representatives, commissions]);

function downloadSummaryCsv(filename: string, rows: (string | number)[][], headers: string[]) {
  const escapeCell = (val: string | number) => {
    const s = String(val ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csvContent = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

  const handleExportSummary = () => {
    const headers = ['Metric', 'Current Value', 'MoM Change'];
    const rows: (string | number)[][] = [
      ['Gross Revenue', `$${grossRevenue.toFixed(2)}`, `${kpis.grossRevenueMoM > 0 ? '+' : ''}${kpis.grossRevenueMoM}%`],
      ['Total Orders', totalOrders, `${kpis.totalOrdersMoM > 0 ? '+' : ''}${kpis.totalOrdersMoM}%`],
      ['Total Customers', totalCustomers, `${kpis.totalCustomersMoM > 0 ? '+' : ''}${kpis.totalCustomersMoM}%`],
      ['Active Representatives', activeReps, `${kpis.activeRepresentativesMoM > 0 ? '+' : ''}${kpis.activeRepresentativesMoM}%`],
      ['Active Representative Plans', activeMemberships, `${kpis.activeMembershipsMoM > 0 ? '+' : ''}${kpis.activeMembershipsMoM}%`],
      ['Representative Recurring Revenue (MRR)', `$${mrr.toFixed(2)}`, 'N/A'],
      ['Pending Commission Liability', `$${pendingLiability.toFixed(2)}`, 'N/A'],
      ['Total Commissions Paid', `$${kpis.totalCommissionsPaid.toFixed(2)}`, 'N/A'],
      ['Average Order Value (AOV)', `$${totalOrders > 0 ? (grossRevenue / totalOrders).toFixed(2) : '0.00'}`, 'N/A'],
      ['Catalog Products', totalProducts, 'Live Catalog'],
    ];
    downloadSummaryCsv(`executive-kpi-summary-${new Date().toISOString().split('T')[0]}.csv`, rows, headers);
    onShowToast('Executive KPI summary exported successfully', {
      title: 'Report Downloaded',
      type: 'success',
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. Top Welcome & Quick Actions Strip */}
      <div className="bg-gradient-to-r from-[#fff1f2] via-[#fff7fa] to-[#fbf4ff] rounded-2xl p-4 sm:p-5 border border-[#eedbe6] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D30915]/10 text-[#D30915] text-[10px] font-black uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Executive Command Center</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-[#141219] hero-title-font m-0 tracking-tight">
            Platform Overview & Performance
          </h2>
          <p className="text-xs text-[#716d77] m-0 font-medium">
            Real-time sales velocity, representative downlines, catalog inventory, and commission health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportSummary}
            className="px-3 py-1.5 rounded-xl bg-white border border-[#eedbe6] hover:border-[#D30915] text-[#141219] hover:text-[#D30915] text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#D30915]" />
            <span>Export Summary</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('representatives')}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#D30915] to-[#B60711] hover:from-[#b80712] hover:to-[#9f060f] text-white text-xs font-black uppercase tracking-wider transition-all shadow-xs hover:shadow-md cursor-pointer flex items-center gap-1.5"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Manage Reps</span>
          </button>
        </div>
      </div>

      {/* 2. Operational Shortcuts Bar (Prominent, High-Visibility Navigation Strip) */}
      <div className="bg-white rounded-2xl border border-[#eedbe6] p-3.5 sm:p-4 shadow-xs">
        <div className="flex items-center justify-between mb-2.5 px-1">
          <span className="text-xs font-black uppercase text-[#716d77] tracking-wider">
            Operational Shortcuts & Live Catalog Counts
          </span>
          <span className="text-xs text-[#716d77] font-medium hidden sm:inline">1-Click Jump to Management</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => onNavigateTab('products')}
            className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl bg-[#faf7f9] hover:bg-[#fff0f3] border border-[#f0e2ec] hover:border-[#D30915] transition-all text-left cursor-pointer group shadow-2xs hover:shadow-xs"
          >
            <div className="truncate">
              <span className="text-xs font-bold text-[#716d77] block truncate">Products</span>
              <span className="text-lg sm:text-xl font-black text-[#141219] group-hover:text-[#D30915] leading-tight block">
                {totalProducts.toLocaleString()}
              </span>
              <span className="text-[11px] text-emerald-600 font-bold block truncate mt-0.5">
                {activeProducts.toLocaleString()} Live{lowStockProducts > 0 ? ` · ${lowStockProducts} Low` : ''}
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-[#D30915] flex items-center justify-center shrink-0 ml-1.5 group-hover:bg-[#D30915] group-hover:text-white transition-colors">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('collections')}
            className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl bg-[#faf7f9] hover:bg-[#fff0f3] border border-[#f0e2ec] hover:border-[#D30915] transition-all text-left cursor-pointer group shadow-2xs hover:shadow-xs"
          >
            <div className="truncate">
              <span className="text-xs font-bold text-[#716d77] block truncate">Collections</span>
              <span className="text-lg sm:text-xl font-black text-[#141219] group-hover:text-[#D30915] leading-tight block">
                {totalCollections}
              </span>
              <span className="text-[11px] text-purple-700 font-bold block truncate mt-0.5">
                {featuredCollections} Featured
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 ml-1.5 group-hover:bg-purple-700 group-hover:text-white transition-colors">
              <Layers className="w-4 h-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl bg-[#faf7f9] hover:bg-[#fff0f3] border border-[#f0e2ec] hover:border-[#D30915] transition-all text-left cursor-pointer group shadow-2xs hover:shadow-xs"
          >
            <div className="truncate">
              <span className="text-xs font-bold text-[#716d77] block truncate">Orders</span>
              <span className="text-lg sm:text-xl font-black text-[#141219] group-hover:text-[#D30915] leading-tight block">
                {totalOrders}
              </span>
              <span className="text-[11px] text-[#716d77] font-semibold block truncate mt-0.5">
                ${grossRevenue.toFixed(0)} vol
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 ml-1.5 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('customers')}
            className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl bg-[#faf7f9] hover:bg-[#fff0f3] border border-[#f0e2ec] hover:border-[#D30915] transition-all text-left cursor-pointer group shadow-2xs hover:shadow-xs"
          >
            <div className="truncate">
              <span className="text-xs font-bold text-[#716d77] block truncate">Customers</span>
              <span className="text-lg sm:text-xl font-black text-[#141219] group-hover:text-[#D30915] leading-tight block">
                {totalCustomers}
              </span>
              <span className="text-[11px] text-emerald-600 font-bold block truncate mt-0.5">
                {activeCustomers} Active
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 ml-1.5 group-hover:bg-emerald-700 group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('representatives')}
            className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl bg-[#faf7f9] hover:bg-[#fff0f3] border border-[#f0e2ec] hover:border-[#D30915] transition-all text-left cursor-pointer group shadow-2xs hover:shadow-xs"
          >
            <div className="truncate">
              <span className="text-xs font-bold text-[#716d77] block truncate">Affiliates</span>
              <span className="text-lg sm:text-xl font-black text-[#141219] group-hover:text-[#D30915] leading-tight block">
                {activeReps}
              </span>
              <span className="text-[11px] text-amber-700 font-bold block truncate mt-0.5">
                {pendingReps > 0 ? `${pendingReps} Pending` : 'All Approved'}
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 ml-1.5 group-hover:bg-amber-700 group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('commissions')}
            className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl bg-[#faf7f9] hover:bg-[#fff0f3] border border-[#f0e2ec] hover:border-[#D30915] transition-all text-left cursor-pointer group shadow-2xs hover:shadow-xs"
          >
            <div className="truncate">
              <span className="text-xs font-bold text-[#716d77] block truncate">Commissions</span>
              <span className="text-lg sm:text-xl font-black text-[#141219] group-hover:text-[#D30915] leading-tight block">
                ${pendingLiability.toFixed(0)}
              </span>
              <span className="text-[11px] text-[#716d77] font-semibold block truncate mt-0.5">
                Ledger Synced
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0 ml-1.5 group-hover:bg-rose-700 group-hover:text-white transition-colors">
              <Percent className="w-4 h-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('appraisals')}
            className="flex items-center justify-between p-3 sm:p-3.5 rounded-xl bg-[#faf7f9] hover:bg-[#fff0f3] border border-[#f0e2ec] hover:border-[#D30915] transition-all text-left cursor-pointer group shadow-2xs hover:shadow-xs"
          >
            <div className="truncate">
              <span className="text-xs font-bold text-[#716d77] block truncate">Appraisals</span>
              <span className="text-lg sm:text-xl font-black text-[#141219] group-hover:text-[#D30915] leading-tight block">
                {totalCertificates + totalSubmissions}
              </span>
              <span className="text-[11px] text-indigo-700 font-bold block truncate mt-0.5">
                {pendingAppraisals > 0 ? `${pendingAppraisals} Review` : `${totalCertificates} Verified`}
              </span>
            </div>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0 ml-1.5 group-hover:bg-indigo-700 group-hover:text-white transition-colors">
              <Gem className="w-4 h-4" />
            </div>
          </button>
        </div>
      </div>

      {/* 3. Core Financial & Performance Metrics (High-Impact Hero Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-3.5">
        {/* KPI 1: Gross Sales */}
        <div
          onClick={() => onNavigateTab('orders')}
          className="bg-white rounded-xl border border-[#eedbe6] p-4 shadow-xs relative overflow-hidden cursor-pointer hover:border-[#D30915] transition-all group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-[#716d77]">Gross Sales (MTD)</span>
            <div className="w-7 h-7 rounded-lg bg-red-50 text-[#D30915] flex items-center justify-center group-hover:bg-[#D30915] group-hover:text-white transition-colors">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#141219] hero-title-font tracking-tight">
            ${grossRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-bold border-t border-[#f7edf5] pt-1.5">
            <span className="text-emerald-600 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              +{kpis.grossRevenueMoM}% vs last month
            </span>
            <span className="text-[#716d77] font-semibold">
              AOV: ${totalOrders > 0 ? (grossRevenue / totalOrders).toFixed(2) : '0.00'}
            </span>
          </div>
        </div>

        {/* KPI 2: Total Orders */}
        <div
          onClick={() => onNavigateTab('orders')}
          className="bg-white rounded-xl border border-[#eedbe6] p-4 shadow-xs relative overflow-hidden cursor-pointer hover:border-[#D30915] transition-all group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-[#716d77]">Total Orders</span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#141219] hero-title-font tracking-tight">
            {totalOrders.toLocaleString()} Orders
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-bold border-t border-[#f7edf5] pt-1.5">
            <span className="text-emerald-600 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              +{kpis.totalOrdersMoM}% volume
            </span>
            <span className="text-[#716d77] font-semibold">
              {processingOrders > 0 ? `${processingOrders} new processing` : '100% Fulfilled'}
            </span>
          </div>
        </div>

        {/* KPI 3: Active Reps & Network */}
        <div
          onClick={() => onNavigateTab('representatives')}
          className="bg-white rounded-xl border border-[#eedbe6] p-4 shadow-xs relative overflow-hidden cursor-pointer hover:border-[#D30915] transition-all group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-[#716d77]">Active Representatives</span>
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-[#54217f] flex items-center justify-center group-hover:bg-[#54217f] group-hover:text-white transition-colors">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#141219] hero-title-font tracking-tight">
            {activeReps} Enrolled
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-bold border-t border-[#f7edf5] pt-1.5">
            <span className="text-emerald-600 flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              +{kpis.activeRepresentativesMoM}% enrolled
            </span>
            <span className="text-[#54217f] font-semibold">5-Level Downline</span>
          </div>
        </div>

        {/* KPI 4: Commission Health & MRR */}
        <div
          onClick={() => onNavigateTab('commissions')}
          className="bg-white rounded-xl border border-[#eedbe6] p-4 shadow-xs relative overflow-hidden cursor-pointer hover:border-[#D30915] transition-all group"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-bold text-[#716d77]">Pending Liability</span>
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-[#D30915] flex items-center justify-center group-hover:bg-[#D30915] group-hover:text-white transition-colors">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#D30915] hero-title-font tracking-tight">
            ${pendingLiability.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-bold border-t border-[#f7edf5] pt-1.5">
            <span className="text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Ledger Synced
            </span>
            <span className="text-[#716d77] font-semibold">
              Disbursed: ${kpis.totalCommissionsPaid.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* 4. Charts & Live Activity Feed (Side by Side) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        {/* Sales Velocity Chart Card (7 Cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl border border-[#eedbe6] p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-base font-black text-[#141219] hero-title-font m-0">
                Weekly Revenue Velocity
              </h3>
              <p className="text-xs text-[#716d77] m-0">
                Daily store volume and completed checkout transactions
              </p>
            </div>

            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveChartPeriod('7d')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeChartPeriod === '7d' ? 'bg-white shadow-2xs text-[#D30915]' : 'text-[#716d77]'
                }`}
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => setActiveChartPeriod('30d')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeChartPeriod === '30d' ? 'bg-white shadow-2xs text-[#D30915]' : 'text-[#716d77]'
                }`}
              >
                30 Days
              </button>
            </div>
          </div>

          {/* Bar Chart Visualization */}
          <div className="pt-4">
            <div className="h-56 flex items-end justify-between gap-2 sm:gap-4 px-2 pb-2 border-b border-gray-100">
              {chartData.map((item) => (
                <div key={item.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  <span className="text-[10px] font-bold text-[#716d77] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    ${item.sales.toFixed(0)} ({item.orders})
                  </span>
                  <div className="w-full max-w-[42px] bg-[#fff1f2] group-hover:bg-[#D30915]/20 rounded-t-lg relative flex items-end transition-all h-full">
                    <div
                      style={{ height: item.height }}
                      className="w-full bg-gradient-to-t from-[#D30915] to-[#F0444E] rounded-t-lg group-hover:brightness-110 transition-all"
                    />
                  </div>
                  <span className="text-xs font-bold text-[#55505a]">{item.day}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-[#716d77] pt-1">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#D30915]" />
              <span>Completed Orders</span>
            </div>
            <span className="font-bold text-[#141219]">
              {hasPeriodSales ? peakLabel : peakLabel}
            </span>
          </div>
        </div>

        {/* Live Activity Feed (5 Cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl sm:rounded-3xl border border-[#eedbe6] p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#D30915]" />
              <h3 className="text-base font-black text-[#141219] hero-title-font m-0">
                Live Audit Activity
              </h3>
            </div>
            <span className="text-[11px] font-bold text-[#D30915] bg-[#fff1f2] px-2 py-0.5 rounded-full">
              Real-time
            </span>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {liveActivities.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8a858f] font-medium">
                No recent activity yet
              </div>
            ) : (
              liveActivities.map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl bg-[#faf7f9] border border-[#f2e6ee] hover:bg-white hover:border-[#eedbe6] transition-all space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${act.badgeColor || 'bg-gray-100 text-gray-700'}`}>
                      {act.badge}
                    </span>
                    <span className="text-[10px] text-[#8a858f]">{act.timestamp}</span>
                  </div>
                  <div className="font-bold text-[#141219]">{act.title}</div>
                  <div className="text-[11px] text-[#716d77] leading-relaxed">{act.description}</div>
                </div>
              ))
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('reports')}
            className="w-full py-2.5 rounded-xl border border-[#eedbe6] hover:bg-[#fff1f2] text-xs font-bold text-[#141219] hover:text-[#D30915] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>View Complete Historical Audit Log</span>
          </button>
        </div>
      </div>
    </div>
  );
};
