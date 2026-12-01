'use client';

import { StockGrid } from './StockGrid';
import { TransactionHistory } from './TransactionHistory';
import { StockDetailSlide } from './StockDetailSlide';
import { useStock } from '@/contexts/StockContext';
import { Loader2 } from 'lucide-react';

export function DashboardShell() {
  const { loading, error, refreshData } = useStock();

  if (loading) {
    return (
      <section className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-indigo-600" />
          <p className="text-slate-600">Đang tải dữ liệu...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-red-600 mb-4">Lỗi: {error}</p>
          <button
            onClick={refreshData}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Thử lại
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-8">
      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-500">Inventory Dashboard</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">Theo dõi tồn kho bộ phận Finishing </h1>
            <p className="mt-2 max-w-2xl text-slate-600">Live dashboard hiển thị tồn kho theo model, trạng thái kịp thời và tra cứu lịch sử 6 tháng gần nhất.</p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        <div className="space-y-6">
          <StockGrid />
          <TransactionHistory />
        </div>
        <StockDetailSlide />
      </div>
    </section>
  );
}
