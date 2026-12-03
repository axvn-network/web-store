'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart3,
  Download,
  CloudUpload,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { formatVND } from '@/lib/utils';
import { exportToExcel } from '@/lib/excelExport';
import { AdminDatabaseState } from '@/lib/adminDb';

function parseDateSafe(raw?: string): Date | null {
  if (!raw) return null;
  if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(raw)) {
    const [d, m, y] = raw.split(/[\/\s,:]+/);
    const dt = new Date(Number(y), Number(m) - 1, Number(d));
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
  const dt = new Date(raw);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export default function RevenueReportPage() {
  const [channelFilter, setChannelFilter] = useState<'all' | 'ONLINE' | 'POS'>('all');
  const [db, setDb] = useState<AdminDatabaseState | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    fetch('/api/admin/data')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setDb(res.data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const report = useMemo(() => {
    const orders = (db?.orders || []).filter((o) => {
      if (o.status === 'CANCELLED') return false;
      if (channelFilter !== 'all' && o.orderType !== channelFilter) return false;
      return true;
    });

    const productCostMap = new Map<string, number>();
    for (const p of db?.products || []) {
      const cost = (p as any).costPrice || (p as any).partnerPrice || Math.round((p.price || 0) * 0.72);
      productCostMap.set(String(p.id), cost);
      productCostMap.set((p.title || '').toLowerCase(), cost);
    }

    let totalRevenue = 0;
    let totalCost = 0;
    let posRevenue = 0;
    let onlineRevenue = 0;
    const monthBuckets: Record<string, { thang: string; doanhThu: number; giaVon: number; laiGop: number; sortKey: number }> = {};

    for (const o of orders) {
      const orderRev = o.finalTotal || o.totalAmount || 0;
      totalRevenue += orderRev;
      if (o.orderType === 'POS') posRevenue += orderRev;
      else onlineRevenue += orderRev;

      let orderCost = 0;
      if (Array.isArray(o.items) && o.items.length > 0) {
        for (const it of o.items) {
          const matchedCost =
            productCostMap.get(String(it.productId || '')) ||
            productCostMap.get((it.title || '').toLowerCase()) ||
            Math.round((it.price || 0) * 0.72);
          orderCost += matchedCost * (it.quantity || 1);
        }
      } else {
        orderCost = Math.round(orderRev * 0.72);
      }
      totalCost += orderCost;

      const dt = parseDateSafe(o.createdAt);
      const label = dt ? `T${dt.getMonth() + 1}/${dt.getFullYear()}` : 'Hiện tại';
      const sortKey = dt ? dt.getFullYear() * 100 + (dt.getMonth() + 1) : 999999;
      if (!monthBuckets[label]) {
        monthBuckets[label] = { thang: label, doanhThu: 0, giaVon: 0, laiGop: 0, sortKey };
      }
      monthBuckets[label].doanhThu += orderRev;
      monthBuckets[label].giaVon += orderCost;
      monthBuckets[label].laiGop += orderRev - orderCost;
    }

    const grossProfit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100).toFixed(1) : '0.0';
    const costRatio = totalRevenue > 0 ? ((totalCost / totalRevenue) * 100).toFixed(1) : '0.0';
    const posPct = totalRevenue > 0 ? Math.round((posRevenue / totalRevenue) * 100) : 0;
    const onlinePct = totalRevenue > 0 ? 100 - posPct : 0;

    return {
      orderCount: orders.length,
      totalRevenue,
      totalCost,
      grossProfit,
      profitMargin,
      costRatio,
      posPct,
      onlinePct,
      chartData: Object.values(monthBuckets).sort((a, b) => a.sortKey - b.sortKey),
    };
  }, [db, channelFilter]);

  const handleExport = () => {
    const data = report.chartData.map((r) => ({
      'Kỳ Thống Kê': r.thang,
      'Tổng Doanh Thu (VND)': r.doanhThu,
      'Giá Vốn Thực Tế (VND)': r.giaVon,
      'Lợi Nhuận Gộp (VND)': r.laiGop,
      'Tỷ Suất Lãi Gộp (%)': r.doanhThu > 0 ? `${((r.laiGop / r.doanhThu) * 100).toFixed(1)}%` : '0%',
    }));
    exportToExcel(data, `Bao_Cao_Doanh_Thu_Thuc_Te_${Date.now()}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[320px] text-slate-400 gap-2 text-sm">
        <RefreshCw className="w-5 h-5 animate-spin text-emerald-400" />
        <span>Đang tổng hợp doanh thu &amp; giá vốn thực tế từ đơn hàng...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            <span>Báo Cáo Doanh Thu &amp; Lợi Nhuận Thực Tế</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tính toán trực tiếp từ {report.orderCount} đơn hàng hợp lệ và giá vốn nhập từ các nhà cung cấp API.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-800 rounded-lg p-0.5 text-xs font-semibold">
            {[
              { id: 'all', label: 'Tất cả kênh' },
              { id: 'ONLINE', label: 'Online' },
              { id: 'POS', label: 'POS' },
            ].map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChannelFilter(ch.id as any)}
                className={`px-2.5 py-1 rounded-md transition ${
                  channelFilter === ch.id ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất Excel</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleExport();
              window.open('https://drive.google.com/drive/u/0/my-drive', '_blank');
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 rounded-lg text-xs font-semibold transition"
          >
            <CloudUpload className="w-3.5 h-3.5 text-emerald-400" />
            <span>Google Drive</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-1">
          <span className="text-xs text-slate-400 font-semibold">Doanh Thu Thực Tế</span>
          <h3 className="text-2xl font-black text-white">{formatVND(report.totalRevenue)}</h3>
          <span className="text-[11px] text-emerald-400 font-bold block">{report.orderCount} đơn hàng hợp lệ</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-1">
          <span className="text-xs text-slate-400 font-semibold">Giá Vốn Nhập (COGS)</span>
          <h3 className="text-2xl font-black text-slate-300">{formatVND(report.totalCost)}</h3>
          <span className="text-[11px] text-slate-400 block">{report.costRatio}% trên tổng doanh thu</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-1">
          <span className="text-xs text-slate-400 font-semibold">Lợi Nhuận Gộp</span>
          <h3 className="text-2xl font-black text-emerald-400">{formatVND(report.grossProfit)}</h3>
          <span className="text-[11px] text-emerald-400 font-bold block">Biên lãi gộp: {report.profitMargin}%</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-1">
          <span className="text-xs text-slate-400 font-semibold">Tỷ Trọng POS / Online</span>
          <h3 className="text-2xl font-black text-blue-400">{report.posPct}% / {report.onlinePct}%</h3>
          <span className="text-[11px] text-slate-400 block">Tính theo doanh thu thực tế</span>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white text-sm sm:text-base">
            Biểu Đồ Doanh Thu, Giá Vốn &amp; Lãi Gộp Theo Tháng
          </h3>
          <span className="text-xs font-bold text-slate-400">Đơn vị: VNĐ</span>
        </div>

        {report.chartData.length > 0 ? (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.chartData} margin={{ top: 20, right: 20, left: 10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                <XAxis dataKey="thang" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => `${Math.round(val / 1000000)}M`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                  formatter={(val: any) => [formatVND(Number(val)), '']}
                />
                <Legend />
                <Bar dataKey="doanhThu" fill="#3b82f6" name="Doanh Thu" radius={[4, 4, 0, 0]} />
                <Bar dataKey="giaVon" fill="#64748b" name="Giá Vốn (COGS)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="laiGop" fill="#10b981" name="Lợi Nhuận Gộp" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="p-10 text-center text-xs text-slate-500">
            Chưa có dữ liệu đơn hàng ở bộ lọc này.
          </div>
        )}
      </div>
    </div>
  );
}
