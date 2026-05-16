'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStock } from '@/contexts/StockContext';

export function StockDetailSlide() {
  const { stockData } = useStock();
  const [currentIndex, setCurrentIndex] = useState(0);

  const warehouses = Object.keys(stockData);

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % warehouses.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + warehouses.length) % warehouses.length);
  };

  const currentWarehouse = warehouses[currentIndex];
  const currentStock = stockData[currentWarehouse]?.filter(item => item.quantity > 0) || [];

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Chi tiết tồn kho</h2>
          <p className="text-sm text-slate-600">Xem chi tiết model trong từng kho</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={prevSlide}
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm text-slate-600">
            {currentIndex + 1} / {warehouses.length}
          </span>
          <button
            onClick={nextSlide}
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-4 rounded-lg bg-slate-50 p-4">
        <h3 className="text-lg font-medium text-slate-900">{currentWarehouse}</h3>
        <p className="text-sm text-slate-600">Tổng: {currentStock.reduce((sum, item) => sum + item.quantity, 0)} items</p>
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
                  <div className="mt-1 flex gap-2">
                    {Object.entries(item.attributes).map(([key, value]) => (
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