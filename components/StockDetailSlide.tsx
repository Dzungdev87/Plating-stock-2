'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { useStock, StockItem } from '@/contexts/StockContext';

export function StockDetailSlide() {
  const { stockData } = useStock();
  const [currentIndex, setCurrentIndex] = useState(0);

  const warehouses = Object.keys(stockData);
  const safeIndex = warehouses.length > 0 ? currentIndex % warehouses.length : 0;

  const nextSlide = () => {
    if (warehouses.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % warehouses.length);
  };

  const prevSlide = () => {
    if (warehouses.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + warehouses.length) % warehouses.length);
  };

  const currentWarehouse = warehouses[safeIndex] || '';
  const currentStock = (stockData[currentWarehouse] || []).filter((item) => item.quantity > 0);
  const currentTotalQty = currentStock.reduce((sum, item) => sum + item.quantity, 0);

  const totalAllWarehousesQty = warehouses.reduce((total, wh) => {
    const whSum = (stockData[wh] || [])
      .filter((i) => i.quantity > 0)
      .reduce((s, i) => s + i.quantity, 0);
    return total + whSum;
  }, 0);

  const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;

  const formatAttributes = (attrs: Record<string, string>) =>
    Object.entries(attrs || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join('; ');

  const triggerCsvDownload = (csvLines: string[], filename: string) => {
    // UTF-8 BOM giúp mở trực tiếp bằng Microsoft Excel không bị lỗi font tiếng Việt
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getTimestampStrings = () => {
    const now = new Date();
    const displayTime = now.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    const pad = (n: number) => String(n).padStart(2, '0');
    const fileStamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(
      now.getHours()
    )}h${pad(now.getMinutes())}`;
    return { displayTime, fileStamp };
  };

  // Xuất Excel tồn kho của riêng kho đang xem (0 byte Egress - lấy trực tiếp từ dữ liệu Realtime)
  const handleExportCurrentWarehouse = () => {
    if (!currentWarehouse || currentStock.length === 0) return;

    const { displayTime, fileStamp } = getTimestampStrings();
    const sortedItems = [...currentStock].sort((a, b) => b.quantity - a.quantity);

    const lines: string[] = [
      ['Thời điểm chốt tồn', 'Kho hàng', 'Model', 'SKU', 'Thuộc tính', 'Số lượng tồn (cái)']
        .map(escapeCsv)
        .join(','),
      ...sortedItems.map((item: StockItem) =>
        [
          displayTime,
          currentWarehouse,
          item.model,
          item.sku,
          formatAttributes(item.attributes),
          item.quantity
        ]
          .map(escapeCsv)
          .join(',')
      ),
      ['', currentWarehouse, 'TỔNG CỘNG', '', '', currentTotalQty].map(escapeCsv).join(',')
    ];

    const safeWhSlug = currentWarehouse.replace(/[\\/:*?"<>|\s]+/g, '-');
    triggerCsvDownload(lines, `ton-kho-${safeWhSlug}-${fileStamp}.csv`);
  };

  // Xuất Excel tồn kho của toàn bộ các kho tại thời điểm hiện tại (0 byte Egress)
  const handleExportAllWarehouses = () => {
    if (totalAllWarehousesQty === 0) return;

    const { displayTime, fileStamp } = getTimestampStrings();
    const lines: string[] = [
      ['Thời điểm chốt tồn', 'Kho hàng', 'Model', 'SKU', 'Thuộc tính', 'Số lượng tồn (cái)']
        .map(escapeCsv)
        .join(',')
    ];

    warehouses.forEach((wh) => {
      const items = (stockData[wh] || [])
        .filter((i) => i.quantity > 0)
        .sort((a, b) => b.quantity - a.quantity);

      if (items.length === 0) return;

      const whSubtotal = items.reduce((s, i) => s + i.quantity, 0);
      items.forEach((item) => {
        lines.push(
          [displayTime, wh, item.model, item.sku, formatAttributes(item.attributes), item.quantity]
            .map(escapeCsv)
            .join(',')
        );
      });
      lines.push(['', wh, `Cộng ${wh}`, '', '', whSubtotal].map(escapeCsv).join(','));
    });

    lines.push(['', 'TẤT CẢ CÁC KHO', 'TỔNG TỒN TOÀN BỘ', '', '', totalAllWarehousesQty].map(escapeCsv).join(','));
    triggerCsvDownload(lines, `ton-kho-tat-ca-kho-${fileStamp}.csv`);
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Chi tiết tồn kho</h2>
          <p className="text-sm text-slate-600">Xem chi tiết model trong từng kho</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportAllWarehouses}
            disabled={totalAllWarehousesQty === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Xuất Excel tồn kho hiện tại của tất cả các kho"
          >
            <Download className="h-3.5 w-3.5" />
            Xuất tất cả kho
          </button>

          <button
            type="button"
            onClick={prevSlide}
            disabled={warehouses.length <= 1}
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40"
            aria-label="Kho trước"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm text-slate-600">
            {warehouses.length > 0 ? `${safeIndex + 1} / ${warehouses.length}` : '0 / 0'}
          </span>
          <button
            type="button"
            onClick={nextSlide}
            disabled={warehouses.length <= 1}
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40"
            aria-label="Kho tiếp theo"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
        <div>
          <h3 className="text-lg font-medium text-slate-900">{currentWarehouse || 'Chưa có kho'}</h3>
          <p className="text-sm text-slate-600">Tổng: {currentTotalQty} cái</p>
        </div>

        <button
          type="button"
          onClick={handleExportCurrentWarehouse}
          disabled={currentStock.length === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title={`Xuất Excel hàng tồn hiện tại của ${currentWarehouse}`}
        >
          <Download className="h-3.5 w-3.5" />
          Xuất kho này
        </button>
      </div>

      <div className="space-y-3">
        {currentStock.length === 0 ? (
          <div className="text-center py-10 text-slate-400 italic">
            Kho này hiện không có model nào có tồn kho
          </div>
        ) : (
          currentStock.map((item, index) => (
            <div key={index} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium text-slate-900">{item.model}</h4>
                  <p className="text-sm text-slate-500">SKU: {item.sku}</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {Object.entries(item.attributes || {}).map(([key, value]) => (
                      <span
                        key={key}
                        className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                      >
                        {key}: {value}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-semibold text-slate-900">{item.quantity}</p>
                  <p className="text-sm text-slate-500">cái</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
