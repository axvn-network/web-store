'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Calculator,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Percent,
  Save,
  RefreshCw,
} from 'lucide-react';
import { formatVND } from '@/lib/utils';

export default function AdminPricingCalculatorPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [costPrice, setCostPrice] = useState<number>(100000);
  const [sellingPrice, setSellingPrice] = useState<number>(150000);

  // Chi phí & thuế theo mô hình vận hành VN
  const [channel, setChannel] = useState<'website' | 'direct' | 'reseller'>('website');
  const [paymentFeePct, setPaymentFeePct] = useState<number>(1.5);
  const [fixedFeePerOrder, setFixedFeePerOrder] = useState<number>(1000);
  const [taxPct, setTaxPct] = useState<number>(1.5); // 1% GTGT + 0.5% TNCN hộ KD (hoặc 10% VAT DN)
  const [affiliatePct, setAffiliatePct] = useState<number>(10);
  const [voucherPct, setVoucherPct] = useState<number>(0);
  const [adsPct, setAdsPct] = useState<number>(5);
  const [refundRatePct, setRefundRatePct] = useState<number>(2);
  const [targetMarginPct, setTargetMarginPct] = useState<number>(20);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  useEffect(() => {
    fetch('/api/admin/data?slice=products')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setProducts(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleSelectProduct = (id: string) => {
    setSelectedProductId(id);
    const found = products.find((p) => String(p.id) === id);
    if (found) {
      const c = Number(found.costPrice || found.partnerPrice || Math.round((found.price || 50000) * 0.8));
      const r = Number(found.price || found.retailPrice || 50000);
      setCostPrice(c);
      setSellingPrice(r);
    }
  };

  const handleChannelPreset = (ch: 'website' | 'direct' | 'reseller') => {
    setChannel(ch);
    if (ch === 'website') {
      setPaymentFeePct(1.5);
      setFixedFeePerOrder(1000);
      setAffiliatePct(10);
      setAdsPct(5);
    } else if (ch === 'direct') {
      setPaymentFeePct(0);
      setFixedFeePerOrder(0);
      setAffiliatePct(0);
      setAdsPct(8);
    } else {
      setPaymentFeePct(0.5);
      setFixedFeePerOrder(0);
      setAffiliatePct(15);
      setAdsPct(0);
    }
  };

  const metrics = useMemo(() => {
    const totalPctCost = (paymentFeePct + taxPct + affiliatePct + voucherPct + adsPct + refundRatePct) / 100;
    const feeOnSale = sellingPrice * totalPctCost + fixedFeePerOrder;
    const netProfit = sellingPrice - costPrice - feeOnSale;
    const marginPct = sellingPrice > 0 ? (netProfit / sellingPrice) * 100 : 0;
    const markupPct = costPrice > 0 ? Math.round(((sellingPrice - costPrice) / costPrice) * 100) : 0;

    // Giá đề xuất để đạt mục tiêu biên lợi nhuận ròng (targetMarginPct)
    const denom = Math.max(0.05, 1 - totalPctCost - targetMarginPct / 100);
    const recommendedPrice = Math.ceil((costPrice + fixedFeePerOrder) / denom / 1000) * 1000;

    return {
      totalPctCost: Math.round(totalPctCost * 1000) / 10,
      feeOnSale: Math.round(feeOnSale),
      netProfit: Math.round(netProfit),
      marginPct: Math.round(marginPct * 10) / 10,
      markupPct,
      recommendedPrice,
    };
  }, [costPrice, sellingPrice, paymentFeePct, fixedFeePerOrder, taxPct, affiliatePct, voucherPct, adsPct, refundRatePct, targetMarginPct]);

  const handleApplyToProduct = async () => {
    if (!selectedProductId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_product_pricing',
          payload: {
            productId: selectedProductId,
            customPrice: metrics.recommendedPrice,
            markupPercent: Math.max(0, Math.round(((metrics.recommendedPrice - costPrice) / Math.max(1, costPrice)) * 100)),
          },
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSellingPrice(metrics.recommendedPrice);
        setToast(`Đã cập nhật giá bán mới (${formatVND(metrics.recommendedPrice)}) vào hệ thống!`);
      } else {
        setToast('Không thể cập nhật giá sản phẩm lúc này.');
      }
    } catch {
      setToast('Lỗi kết nối khi lưu giá bán.');
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed top-16 right-5 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-400" />
            <span>Công Cụ Tính Giá Bán & Biên Lợi Nhuận Thực Tế</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tự động tính giá bán chuẩn sau khi trừ phí cổng thanh toán, thuế VAT/TNCN, hoa hồng CTV, quảng cáo và hoàn trả.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-lg text-xs">
          {[
            { id: 'website', label: 'Website / VietQR' },
            { id: 'direct', label: 'Bán trực tiếp / FB' },
            { id: 'reseller', label: 'Đại lý / API' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => handleChannelPreset(c.id as any)}
              className={`px-3 py-1.5 rounded-md font-semibold transition ${
                channel === c.id ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">
              Chọn nhanh sản phẩm từ kho API để kiểm tra lãi (tùy chọn)
            </label>
            <select
              value={selectedProductId}
              onChange={(e) => handleSelectProduct(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="">-- Nhập thông số thủ công hoặc chọn sản phẩm --</option>
              {products.slice(0, 120).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name || p.title} — Giá bán: {formatVND(p.price || p.retailPrice || 0)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Giá vốn nhập từ NCC API (₫)</label>
              <input
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm font-bold text-amber-400 focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Giá đang bán hiện tại (₫)</label>
              <input
                type="number"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Cấu Hình Phí Sàn, Thuế & Marketing
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Phí cổng thanh toán (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={paymentFeePct}
                  onChange={(e) => setPaymentFeePct(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Phí xử lý cố định (₫/đơn)</label>
                <input
                  type="number"
                  value={fixedFeePerOrder}
                  onChange={(e) => setFixedFeePerOrder(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Thuế (1.5% HKD / 10% VAT)</label>
                <input
                  type="number"
                  step="0.5"
                  value={taxPct}
                  onChange={(e) => setTaxPct(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Hoa hồng Affiliate (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={affiliatePct}
                  onChange={(e) => setAffiliatePct(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Quảng cáo / Ads (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={adsPct}
                  onChange={(e) => setAdsPct(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Dự phòng bảo hành/hoàn (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={refundRatePct}
                  onChange={(e) => setRefundRatePct(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Voucher Shop tài trợ (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={voucherPct}
                  onChange={(e) => setVoucherPct(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-emerald-400 font-semibold mb-1">
                  Biên lợi nhuận ròng mục tiêu (%)
                </label>
                <input
                  type="number"
                  step="1"
                  value={targetMarginPct}
                  onChange={(e) => setTargetMarginPct(Number(e.target.value) || 0)}
                  className="w-full px-2.5 py-1.5 bg-slate-950 border border-emerald-500/40 rounded-lg text-emerald-400 font-bold"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Live Output */}
        <div className="lg:col-span-5 space-y-4">
          <div
            className={`p-5 rounded-xl border ${
              metrics.netProfit >= 0
                ? 'bg-emerald-950/20 border-emerald-500/30'
                : 'bg-red-950/20 border-red-500/30'
            } space-y-4`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Kiểm Tra Lãi Giá Đang Bán
              </span>
              {metrics.netProfit >= 0 ? (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" /> Đang Có Lãi
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[11px] font-bold flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Cảnh Báo Lỗ
                </span>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Giá vốn nhập NCC:</span>
                <span className="font-bold text-slate-200">{formatVND(costPrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tổng phí & thuế ({metrics.totalPctCost}% + {formatVND(fixedFeePerOrder)}):</span>
                <span className="font-bold text-amber-400">-{formatVND(metrics.feeOnSale)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-800 text-sm">
                <span className="font-bold text-white">Lãi ròng thu về / đơn:</span>
                <span className={`font-black ${metrics.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {formatVND(metrics.netProfit)} ({metrics.marginPct}%)
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Markup trên giá vốn:</span>
                <span>+{metrics.markupPct}%</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl space-y-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-1.5">
                <Percent className="w-4 h-4" /> Giá Bán Đề Xuất Chuẩn
              </span>
              <p className="text-[11px] text-slate-400 mt-1">
                Mức giá làm tròn hàng nghìn đảm bảo đạt đúng biên lãi ròng <strong className="text-white">{targetMarginPct}%</strong> sau mọi chi phí.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-950 border border-blue-500/30 text-center">
              <div className="text-2xl sm:text-3xl font-black text-blue-400">
                {formatVND(metrics.recommendedPrice)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Lãi ròng dự kiến: <strong className="text-emerald-400">{formatVND(Math.round(metrics.recommendedPrice * (targetMarginPct / 100)))}</strong> / đơn
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSellingPrice(metrics.recommendedPrice)}
                className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-lg transition"
              >
                Thử vào giá đang bán
              </button>
              {selectedProductId && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleApplyToProduct}
                  className="flex-1 py-2.5 px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black rounded-lg transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>Áp Dụng Lên Web</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
