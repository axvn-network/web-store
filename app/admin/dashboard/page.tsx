'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  DollarSign,
  ShoppingCart,
  Boxes,
  Users,
  TrendingUp,
  AlertTriangle,
  Eye,
  Clock,
  Building2,
  RefreshCw,
  Store,
  Network,
  Sparkles,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatVND } from '@/lib/utils';
import { AdminDatabaseState } from '@/lib/adminDb';
import { STORE_TAXONOMY, STORE_PLATFORMS } from '@/data/storeData';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminDatabaseState | null>(null);
  const [providers, setProviders] = useState<any[]>([]);
  const [aiHub, setAiHub] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<'today' | '7days' | '30days'>('30days');

  const fetchDashboardData = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/admin/data').then((r) => r.json()),
      fetch('/api/admin/providers').then((r) => r.json()).catch(() => ({ success: false })),
      fetch('/api/admin/ai-hub').then((r) => r.json()).catch(() => ({ success: false })),
    ])
      .then(([resData, resProviders, resAi]) => {
        if (resData.success && resData.data) setData(resData.data);
        if (resProviders.success && resProviders.data) setProviders(resProviders.data);
        if (resAi.success && resAi.data) setAiHub(resAi.data);
      })
      .catch((err) => console.error('Error fetching dashboard', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
          <span className="text-sm font-medium">Đang tải dữ liệu thực tế hệ thống...</span>
        </div>
      </div>
    );
  }

  const parseOrderDate = (raw?: string): Date | null => {
    if (!raw) return null;
    if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(raw)) {
      const [d, m, y] = raw.split(/[\/\s,:]+/);
      const dt = new Date(Number(y), Number(m) - 1, Number(d));
      return Number.isNaN(dt.getTime()) ? null : dt;
    }
    const dt = new Date(raw);
    return Number.isNaN(dt.getTime()) ? null : dt;
  };

  const nowMs = Date.now();
  const cutoffMs =
    timeFilter === 'today'
      ? 24 * 60 * 60 * 1000
      : timeFilter === '7days'
      ? 7 * 24 * 60 * 60 * 1000
      : 30 * 24 * 60 * 60 * 1000;

  const filteredOrders = data.orders.filter((o) => {
    const dt = parseOrderDate(o.createdAt);
    if (!dt) return true;
    return nowMs - dt.getTime() <= cutoffMs || timeFilter === '30days';
  });

  const validOrders = filteredOrders.filter((o) => o.status !== 'CANCELLED');
  const totalRevenue = validOrders.reduce((sum, o) => sum + (o.finalTotal || o.totalAmount || 0), 0);
  const allTimeRevenue = data.orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + (o.finalTotal || o.totalAmount || 0), 0);

  const completedOrders = data.orders.filter((o) => o.status === 'COMPLETED').length;
  const pendingOrders = data.orders.filter((o) => o.status === 'PENDING').length;
  const completionRate = data.orders.length > 0 ? Math.round((completedOrders / data.orders.length) * 100) : 0;

  const lowStockItems = data.stocks.filter((s) => s.available <= s.minAlert);
  const lowStockCount = lowStockItems.length;
  const totalCustomers = data.customers.length;
  const vipCustomersCount = data.customers.filter((c) => c.rank === 'VIP' || c.totalSpent >= 5000000).length;

  const totalSuppliersDebt = data.suppliers.reduce((sum, s) => sum + (s.balanceDue || 0), 0);
  const topDebtSuppliers = [...data.suppliers]
    .filter((s) => (s.balanceDue || 0) > 0)
    .sort((a, b) => (b.balanceDue || 0) - (a.balanceDue || 0))
    .slice(0, 2)
    .map((s) => s.name)
    .join(' & ');

  const activeCatalogCount = data.products.filter((p: any) => !p.status || p.status === 'ACTIVE').length;
  const externalProvidersBalance = providers
    .filter((p) => p.code !== 'local')
    .reduce((sum, p) => sum + Number(p.balance || 0), 0);
  const downProvidersCount = providers.filter((p) => p.status !== 'active').length;

  const aiCredits = aiHub?.live?.balance?.credits;
  const aiValueVnd = aiHub?.live?.balance?.value_vnd;
  const aiModelsCount = aiHub?.live?.models?.length || 0;

  // Revenue timeline strictly aggregated from real orders
  const historyMap: Record<string, { date: string; doanhThu: number; donHang: number; sortKey: number }> = {};
  for (const o of validOrders) {
    const dt = parseOrderDate(o.createdAt);
    const label = dt ? `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}` : 'Gần đây';
    const sortKey = dt ? dt.getTime() : 0;
    if (!historyMap[label]) historyMap[label] = { date: label, doanhThu: 0, donHang: 0, sortKey };
    historyMap[label].doanhThu += o.finalTotal || o.totalAmount || 0;
    historyMap[label].donHang += 1;
  }
  const revenueHistory = Object.values(historyMap).sort((a, b) => a.sortKey - b.sortKey);

  const topProductsChart = [...data.products]
    .sort((a, b) => (b.sold || 0) - (a.sold || 0))
    .slice(0, 7)
    .map((p) => ({
      name: p.title.length > 20 ? `${p.title.slice(0, 20)}...` : p.title,
      daBan: p.sold || 0,
    }));

  const orderStatusPie = [
    { name: 'Hoàn thành', value: completedOrders },
    { name: 'Đang xử lý', value: data.orders.filter((o) => ['SHIPPING', 'CONFIRMED', 'PACKING'].includes(o.status)).length },
    { name: 'Chờ xác nhận', value: pendingOrders },
    { name: 'Hủy / Hoàn', value: data.orders.filter((o) => ['CANCELLED', 'RETURNED'].includes(o.status)).length },
  ].filter((item) => item.value > 0);
  const displayOrderStatusPie = orderStatusPie.length > 0 ? orderStatusPie : [{ name: 'Chưa có đơn', value: 1 }];

  // Attention-first problem items (Dashboard Design rule: highlight problems with 1-click action beside them)
  const attentionItems = [
    pendingOrders > 0 && {
      label: `${pendingOrders} đơn chờ duyệt`,
      tone: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
      href: '/admin/orders',
      cta: 'Xử lý đơn →',
    },
    lowStockCount > 0 && {
      label: `${lowStockCount} mã sắp hết kho`,
      tone: 'bg-red-500/15 border-red-500/40 text-red-300',
      href: '/admin/inventory/imports',
      cta: 'Nhập kho →',
    },
    downProvidersCount > 0 && {
      label: `${downProvidersCount} API NCC gián đoạn`,
      tone: 'bg-red-500/15 border-red-500/40 text-red-300',
      href: '/admin/providers',
      cta: 'Kiểm tra API →',
    },
    typeof aiCredits === 'number' && aiCredits < 50 && {
      label: `Quỹ AI còn ${aiCredits.toFixed(1)} cr`,
      tone: 'bg-amber-500/15 border-amber-500/40 text-amber-300',
      href: '/admin/ai-hub?tab=keys',
      cta: 'Nạp / Đổi nguồn →',
    },
  ].filter(Boolean) as { label: string; tone: string; href: string; cta: string }[];

  const totalCatalogTaxonomy = STORE_TAXONOMY.reduce((s, g) => s + g.totalCount, 0) || 1;

  return (
    <div className="space-y-5 tabular-nums">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl">
        <div className="flex items-center gap-3 flex-wrap">
          <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
            Điều Hành Hệ Thống BetaShop
          </h2>
          <span className="inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Số liệu thực DB · {activeCatalogCount} SKU
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 text-xs font-semibold">
            {(
              [
                { id: 'today', label: 'Hôm nay' },
                { id: '7days', label: '7 ngày' },
                { id: '30days', label: '30 ngày' },
              ] as const
            ).map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeFilter(tf.id)}
                className={`px-3 py-1.5 rounded-md transition ${
                  timeFilter === tf.id ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <Link
            href="/admin/ai-hub?tab=chat"
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            <span>AI Hub</span>
          </Link>

          <button
            type="button"
            onClick={fetchDashboardData}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg transition"
            title="Đồng bộ lại từ DB"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Attention-First Monitor Strip (Quiet until something needs action) */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">Cần chú ý:</span>
          {attentionItems.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Hệ thống ổn định · 0 cảnh báo khẩn
            </span>
          ) : (
            attentionItems.map((it) => (
              <Link
                key={it.label}
                href={it.href}
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-bold transition hover:opacity-90 ${it.tone}`}
              >
                <span>{it.label}</span>
                <span className="underline">{it.cta}</span>
              </Link>
            ))
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span>
            NCC nợ: <strong className="text-white">{totalSuppliersDebt > 0 ? formatVND(totalSuppliersDebt) : '0 ₫'}</strong>
            {topDebtSuppliers ? ` (${topDebtSuppliers})` : ''}
          </span>
          <Link href="/admin/orders/pos" className="text-emerald-400 font-bold hover:underline inline-flex items-center gap-1">
            <Store className="w-3.5 h-3.5" /> Mở POS →
          </Link>
        </div>
      </div>

      {/* 4 Primary KPI Cards (Wordless, Tabular-Nums, Honest Baselines & Slim Progress Tracks) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Revenue */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">
              Doanh thu ({timeFilter === 'today' ? 'Hôm nay' : timeFilter === '7days' ? '7N' : '30N'})
            </span>
            <span className="w-7 h-7 rounded-lg bg-slate-800 text-emerald-400 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-black text-white">
              {totalRevenue > 0 ? formatVND(totalRevenue) : '—'}
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3 h-3 text-slate-500" />
              <span>Lũy kế: {allTimeRevenue > 0 ? formatVND(allTimeRevenue) : '0 ₫'}</span>
            </p>
          </div>
          <div className="h-[3px] w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full"
              style={{ width: `${allTimeRevenue > 0 ? Math.min(100, Math.round((totalRevenue / allTimeRevenue) * 100)) : 0}%` }}
            />
          </div>
        </div>

        {/* KPI 2: Orders */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Đơn hàng hệ thống</span>
            <span className="w-7 h-7 rounded-lg bg-slate-800 text-blue-400 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4" />
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-black text-white">
              {data.orders.length} <span className="text-xs font-medium text-slate-400">đơn</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-slate-500" />
              <span>{pendingOrders} chờ duyệt · {completionRate}% hoàn tất</span>
            </p>
          </div>
          <div className="h-[3px] w-full bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 rounded-full" style={{ width: `${completionRate}%` }} />
          </div>
        </div>

        {/* KPI 3: Catalog & Provider Balance */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">Danh mục số &amp; Quỹ NCC</span>
            <span className="w-7 h-7 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-black text-white">
              {activeCatalogCount} <span className="text-xs font-medium text-slate-400">SKU active</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-1">
              Ví API NCC: <strong className="text-slate-200">{formatVND(externalProvidersBalance)}</strong> · {lowStockCount} cảnh báo
            </p>
          </div>
          <div className="h-[3px] w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full"
              style={{ width: `${providers.length > 0 ? Math.round(((providers.length - downProvidersCount) / providers.length) * 100) : 100}%` }}
            />
          </div>
        </div>

        {/* KPI 4: AI Hub Credits & CRM */}
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">AI Credit Hub &amp; CRM</span>
            <span className="w-7 h-7 rounded-lg bg-slate-800 text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>
          <div>
            <h3 className="text-2xl font-black text-white">
              {typeof aiCredits === 'number' ? `${aiCredits.toFixed(2)} cr` : `${aiModelsCount} models`}
            </h3>
            <p className="text-[11px] text-slate-400 mt-1 flex items-center justify-between">
              <span>{aiValueVnd ? `~${formatVND(aiValueVnd)}` : aiHub?.activeProvider?.name || 'External AI'}</span>
              <span>{totalCustomers} KH ({vipCustomersCount} VIP)</span>
            </p>
          </div>
          <div className="h-[3px] w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${typeof aiCredits === 'number' && aiCredits < 50 ? 'bg-amber-400' : 'bg-emerald-500'}`}
              style={{ width: `${typeof aiCredits === 'number' ? Math.min(100, Math.round((aiCredits / 100) * 100)) : 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Revenue Area Chart */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-white text-sm">Doanh Thu Theo Ngày (Đơn Hàng Thực Tế)</h3>
              <p className="text-[11px] text-slate-400">Online + POS · đơn vị VNĐ</p>
            </div>
            <Link href="/admin/reports/revenue" className="text-xs text-emerald-400 font-bold hover:underline">
              Báo cáo chi tiết →
            </Link>
          </div>

          <div className="h-64 w-full">
            {revenueHistory.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                <p>Chưa phát sinh đơn hàng trong khoảng thời gian này.</p>
                <Link href="/admin/orders/pos" className="mt-2 text-emerald-400 font-bold hover:underline">
                  Tạo đơn tại quầy POS →
                </Link>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueHistory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorDoanhThu" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `${Math.round(val / 1000000)}M`} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                    formatter={(val: any) => [formatVND(Number(val)), 'Doanh thu']}
                  />
                  <Area type="monotone" dataKey="doanhThu" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorDoanhThu)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Taxonomy Breakdown Card (5 Categories + Top Platforms) */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-400" />
              <span>Phân Bổ {totalCatalogTaxonomy} Sản Phẩm Số</span>
            </h3>
            <Link href="/admin/categories" className="text-xs text-emerald-400 font-bold hover:underline">
              Danh mục →
            </Link>
          </div>

          <div className="space-y-3">
            {STORE_TAXONOMY.map((grp) => {
              const pct = Math.round((grp.totalCount / totalCatalogTaxonomy) * 100);
              return (
                <div key={grp.slug} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium truncate pr-2">{grp.title}</span>
                    <span className="font-bold text-slate-300 shrink-0">
                      {grp.totalCount} <span className="text-slate-500 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-[3px] w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              Nền tảng chủ lực
            </span>
            <div className="flex flex-wrap gap-1.5">
              {STORE_PLATFORMS.slice(0, 6).map((pf) => (
                <span key={pf.slug} className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
                  {pf.name}: <strong className="text-white">{pf.count}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top Products, Order Status Pie & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm">Top Sản Phẩm Bán Chạy</h3>
            <Link href="/admin/products" className="text-xs text-emerald-400 font-bold hover:underline">
              Tất cả →
            </Link>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProductsChart} layout="vertical" margin={{ top: 5, right: 15, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.35} />
                <XAxis type="number" stroke="#94a3b8" fontSize={10} />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={10} width={105} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                <Bar dataKey="daBan" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Đã bán" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4 flex flex-col justify-between">
          <h3 className="font-bold text-white text-sm">Trạng Thái Đơn Hàng</h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={displayOrderStatusPie} cx="50%" cy="50%" innerRadius={45} outerRadius={68} paddingAngle={3} dataKey="value">
                  {displayOrderStatusPie.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={orderStatusPie.length ? COLORS[index % COLORS.length] : '#334155'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-800 pt-2">
            {(orderStatusPie.length ? orderStatusPie : [{ name: 'Chưa có đơn', value: 0 }]).map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <span className="text-slate-400">{item.name}</span>
                <span className="font-bold text-white">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Cảnh Báo Tồn Kho</span>
            </h3>
            <Link href="/admin/inventory/imports" className="text-xs text-emerald-400 font-bold hover:underline">
              + Nhập kho
            </Link>
          </div>
          <div className="divide-y divide-slate-800 text-xs">
            {lowStockItems.length === 0 ? (
              <p className="py-8 text-center text-slate-500">100% kho đạt định mức tối thiểu.</p>
            ) : (
              lowStockItems.slice(0, 5).map((item) => (
                <div key={item.id} className="py-2 flex items-center justify-between gap-2">
                  <span className="text-slate-200 truncate">{item.productName}</span>
                  <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 font-bold shrink-0">
                    {item.available}/{item.minAlert}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Upstream Providers & AI Gateway Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Network className="w-4 h-4 text-emerald-400" />
            <h3 className="font-bold text-white text-sm">
              Nhà Cung Cấp API &amp; Cổng AI ({providers.filter((p) => p.status === 'active').length}/{providers.length} hoạt động)
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/admin/ai-hub?tab=keys" className="text-blue-400 font-bold hover:underline">
              AI Hub ({aiModelsCount} models) →
            </Link>
            <Link href="/admin/providers" className="text-emerald-400 font-bold hover:underline">
              Quản trị Providers →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          {providers.map((p) => (
            <div key={p.code || p.id} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-200 text-xs truncate">{p.name}</span>
                <span className={`w-2 h-2 rounded-full ${p.status === 'active' ? 'bg-emerald-400' : 'bg-red-500'}`} />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Số dư:</span>
                <strong className="text-slate-200">{formatVND(Number(p.balance || 0))}</strong>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Sản phẩm:</span>
                <Link href={`/admin/products?provider=${p.code}`} className="font-bold text-emerald-400 hover:underline">
                  {p.productsCount ?? 0} mã
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent 10 Orders Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white text-sm">Đơn Hàng Gần Nhất</h3>
          <Link href="/admin/orders" className="text-xs text-emerald-400 font-bold hover:underline">
            Tất cả đơn hàng →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-800/80 text-slate-400 border-b border-slate-700">
              <tr>
                <th className="p-3">Mã Đơn</th>
                <th className="p-3">Kênh</th>
                <th className="p-3">Khách Hàng</th>
                <th className="p-3 text-right">Tổng Tiền</th>
                <th className="p-3">Thanh Toán</th>
                <th className="p-3">Trạng Thái</th>
                <th className="p-3">Thời Gian</th>
                <th className="p-3 text-right">Xem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {data.orders.slice(0, 10).map((o) => (
                <tr key={o.id} className="hover:bg-slate-800/40 transition">
                  <td className="p-3 font-mono font-bold text-emerald-400">#{o.code}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-slate-800 text-slate-300">
                      {o.orderType === 'POS' ? 'POS' : 'ONLINE'}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="font-medium text-slate-200">{o.customerName}</div>
                    <div className="text-[11px] text-slate-400">{o.phone}</div>
                  </td>
                  <td className="p-3 text-right font-extrabold text-white">{formatVND(o.finalTotal || o.totalAmount)}</td>
                  <td className="p-3 text-slate-300">{o.paymentMethod}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        o.status === 'COMPLETED'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : o.status === 'PENDING'
                          ? 'bg-amber-500/20 text-amber-400'
                          : o.status === 'SHIPPING'
                          ? 'bg-blue-500/20 text-blue-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {o.statusText || o.status}
                    </span>
                  </td>
                  <td className="p-3 text-slate-400">{o.createdAt}</td>
                  <td className="p-3 text-right">
                    <Link href={`/admin/orders/${o.id}`} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 inline-flex items-center gap-1 font-semibold">
                      <Eye className="w-3.5 h-3.5" />
                      <span>Xem</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
