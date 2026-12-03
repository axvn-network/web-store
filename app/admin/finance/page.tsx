'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  Wallet,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  FileText,
  Printer,
  Trash2,
  Download,
} from 'lucide-react';
import { formatVND } from '@/lib/utils';
import { exportToExcel } from '@/lib/excelExport';

interface LedgerEntry {
  id: string;
  date: string;
  type: 'IN' | 'OUT';
  category: string;
  description: string;
  amount: number;
  actor: string;
}

const LEDGER_STORAGE_KEY = 'betashop_custom_ledger_v1';

export default function AdminFinancePage() {
  const [customEntries, setCustomEntries] = useState<LedgerEntry[]>([]);
  const [systemEntries, setSystemEntries] = useState<LedgerEntry[]>([]);
  const [filterType, setFilterType] = useState<'ALL' | 'IN' | 'OUT'>('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [newType, setNewType] = useState<'IN' | 'OUT'>('IN');
  const [newCategory, setNewCategory] = useState('Doanh thu đơn hàng');
  const [newDesc, setNewDesc] = useState('');
  const [newAmount, setNewAmount] = useState<number>(500000);

  // Báo giá nhanh B2B
  const [quoteCustomer, setQuoteCustomer] = useState('Công ty Giải Pháp Công Nghệ Việt');
  const [quoteItem, setQuoteItem] = useState('Combo Cloud VPS KVM NVMe 8GB + 50 Proxy 4G Sạch');
  const [quoteQty, setQuoteQty] = useState(1);
  const [quotePrice, setQuotePrice] = useState(3200000);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LEDGER_STORAGE_KEY);
      if (saved) setCustomEntries(JSON.parse(saved));
    } catch {}

    fetch('/api/admin/data')
      .then((r) => r.json())
      .then((res) => {
        if (!res.success || !res.data) return;
        const derived: LedgerEntry[] = [];
        for (const o of res.data.orders || []) {
          if (o.status !== 'CANCELLED') {
            derived.push({
              id: `ORD-${o.code}`,
              date: o.createdAt || 'Gần đây',
              type: 'IN',
              category: o.orderType === 'POS' ? 'Thu bán hàng POS' : 'Thu đơn hàng Online',
              description: `Đơn #${o.code} - ${o.customerName} (${o.paymentMethod || 'VIETQR'})`,
              amount: Number(o.finalTotal || o.totalAmount || 0),
              actor: o.customerName || 'Khách hàng',
            });
          }
        }
        for (const imp of res.data.importVouchers || []) {
          if (imp.status !== 'CANCELLED') {
            derived.push({
              id: imp.code || imp.id,
              date: imp.importDate || imp.createdAt || 'Gần đây',
              type: 'OUT',
              category: 'Chi nhập kho / NCC',
              description: `Phiếu nhập ${imp.code} - ${imp.supplierName || 'Nhà cung cấp'}`,
              amount: Number(imp.paidAmount || imp.totalAmount || 0),
              actor: imp.createdBy || 'Quản trị viên',
            });
          }
        }
        setSystemEntries(derived);
      })
      .catch(() => {});
  }, []);

  const entries = useMemo(() => [...customEntries, ...systemEntries], [customEntries, systemEntries]);

  const summary = useMemo(() => {
    const totalIn = entries.filter((e) => e.type === 'IN').reduce((s, e) => s + e.amount, 0);
    const totalOut = entries.filter((e) => e.type === 'OUT').reduce((s, e) => s + e.amount, 0);
    return {
      totalIn,
      totalOut,
      balance: totalIn - totalOut,
    };
  }, [entries]);

  const filtered = entries.filter((e) => filterType === 'ALL' || e.type === filterType);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesc.trim() || newAmount <= 0) return;
    const item: LedgerEntry = {
      id: `TC-${String(customEntries.length + 1).padStart(3, '0')}`,
      date: new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
      type: newType,
      category: newCategory,
      description: newDesc.trim(),
      amount: Number(newAmount),
      actor: 'Quản trị viên',
    };
    const next = [item, ...customEntries];
    setCustomEntries(next);
    try {
      localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setNewDesc('');
    setShowAdd(false);
  };

  const setEntries = (next: LedgerEntry[]) => {
    const nextCustom = next.filter((e) => e.id.startsWith('TC-'));
    setCustomEntries(nextCustom);
    try {
      localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(nextCustom));
    } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-400" />
            <span>Sổ Quỹ Thu Chi, Dòng Tiền & Báo Giá B2B</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Theo dõi dòng tiền nạp ví các nhà cung cấp API, chi phí quảng cáo, doanh thu thực thu và xuất báo giá nhanh.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportToExcel(entries, 'So_Quy_Thu_Chi_BetaShop')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-bold transition"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Xuất Excel</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs shadow-md transition"
          >
            <Plus className="w-4 h-4" />
            <span>Lập Phiếu Thu / Chi</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-semibold">Tổng Thu Trong Kỳ</p>
            <h3 className="text-xl font-black text-emerald-400 mt-1">{formatVND(summary.totalIn)}</h3>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-semibold">Tổng Chi & Nạp Ví NCC</p>
            <h3 className="text-xl font-black text-red-400 mt-1">{formatVND(summary.totalOut)}</h3>
          </div>
          <div className="p-2.5 rounded-xl bg-red-500/10 text-red-400">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400 font-semibold">Tồn Quỹ Ròng Hiện Tại</p>
            <h3 className="text-xl font-black text-blue-400 mt-1">{formatVND(summary.balance)}</h3>
          </div>
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Ledger Table */}
        <div className="lg:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-bold text-white text-sm">Nhật Ký Sổ Quỹ Thu Chi</h3>
            <div className="flex items-center gap-1 bg-slate-800 p-0.5 rounded-lg text-xs">
              {[
                { id: 'ALL', label: 'Tất cả' },
                { id: 'IN', label: 'Phiếu thu (+)' },
                { id: 'OUT', label: 'Phiếu chi (-)' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterType(t.id as any)}
                  className={`px-3 py-1 rounded-md font-semibold transition ${
                    filterType === t.id ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-800/60 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="p-3">Mã Phiếu</th>
                  <th className="p-3">Ngày</th>
                  <th className="p-3">Hạng Mục & Diễn Giải</th>
                  <th className="p-3 text-right">Số Tiền</th>
                  <th className="p-3 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-800/40 transition">
                    <td className="p-3 font-mono font-bold text-slate-300">{item.id}</td>
                    <td className="p-3 text-slate-400">{item.date}</td>
                    <td className="p-3">
                      <div className="font-semibold text-white">{item.category}</div>
                      <div className="text-[11px] text-slate-400">{item.description}</div>
                    </td>
                    <td className={`p-3 text-right font-black ${item.type === 'IN' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {item.type === 'IN' ? '+' : '-'}{formatVND(item.amount)}
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => setEntries(entries.filter((e) => e.id !== item.id))}
                        className="p-1 text-slate-500 hover:text-red-400 transition"
                        title="Xóa phiếu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Quotation / Invoice Generator */}
        <div className="lg:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              <span>Tạo Báo Giá Nhanh (In / PDF)</span>
            </h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Khách hàng / Doanh nghiệp</label>
              <input
                type="text"
                value={quoteCustomer}
                onChange={(e) => setQuoteCustomer(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
              />
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Tên gói dịch vụ / sản phẩm</label>
              <input
                type="text"
                value={quoteItem}
                onChange={(e) => setQuoteItem(e.target.value)}
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-slate-400 mb-1">Số lượng</label>
                <input
                  type="number"
                  min={1}
                  value={quoteQty}
                  onChange={(e) => setQuoteQty(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Đơn giá (₫)</label>
                <input
                  type="number"
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(Number(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex justify-between text-slate-400">
                <span>Tạm tính:</span>
                <span>{formatVND(quoteQty * quotePrice)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>VAT (10%):</span>
                <span>{formatVND(Math.round(quoteQty * quotePrice * 0.1))}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-emerald-400 pt-1 border-t border-slate-800">
                <span>Tổng thanh toán:</span>
                <span>{formatVND(Math.round(quoteQty * quotePrice * 1.1))}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition"
            >
              <Printer className="w-4 h-4" />
              <span>In Báo Giá / Lưu PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 max-w-md w-full space-y-4">
            <h3 className="text-sm font-bold text-white">Lập Phiếu Thu / Chi Mới</h3>
            <form onSubmit={handleAddEntry} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewType('IN')}
                  className={`py-2 rounded-lg font-bold border ${
                    newType === 'IN' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  + Phiếu Thu
                </button>
                <button
                  type="button"
                  onClick={() => setNewType('OUT')}
                  className={`py-2 rounded-lg font-bold border ${
                    newType === 'OUT' ? 'bg-red-500/20 border-red-500 text-red-400' : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  - Phiếu Chi
                </button>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Hạng mục</label>
                <input
                  type="text"
                  required
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Diễn giải chi tiết</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Nạp vốn API HupSMS đợt 2"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Số tiền (₫)</label>
                <input
                  type="number"
                  required
                  min={1000}
                  value={newAmount}
                  onChange={(e) => setNewAmount(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-white font-bold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-500 text-slate-950 rounded-lg font-bold"
                >
                  Lưu Phiếu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
