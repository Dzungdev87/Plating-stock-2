'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStock } from '@/contexts/StockContext';

const PAGE_SIZE = 10;

export function TransactionHistory() {
  const { transactions } = useStock();
  const [page, setPage] = useState(0);

  const totalPages = Math.ceil(transactions.length / PAGE_SIZE);
  const paged = transactions.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);

    if (minutes < 1) return 'Vừa xong';
    if (minutes < 60) return `${minutes} phút trước`;
    if (hours < 24) return `${hours} giờ trước`;
    return date.toLocaleDateString('vi-VN');
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Lịch sử xuất nhập</h2>
          <p className="text-sm text-slate-600">
            {transactions.length > 0
              ? `Hiển thị ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, transactions.length)} / ${transactions.length} giao dịch`
              : '50 lượt gần nhất'}
          </p>
        </div>

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
              aria-label="Trang trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[3rem] text-center text-sm text-slate-600">
              {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
              aria-label="Trang sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {transactions.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            Chưa có giao dịch nào
          </div>
        ) : (
          paged.map((txn) => (
            <div key={txn.id} className="flex items-center justify-between rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="font-medium text-slate-900">{txn.model}</p>
                <p className="text-sm text-slate-500">{txn.warehouse}</p>
                {txn.note && (
                  <p className="text-xs text-slate-400 mt-0.5 italic">{txn.note}</p>
                )}
              </div>
              <div className="text-right">
                <p className={txn.type === 'IN' ? 'font-semibold text-emerald-600' : 'font-semibold text-rose-600'}>
                  {txn.type === 'IN' ? `+${txn.quantity}` : `-${txn.quantity}`}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {txn.type === 'IN' ? 'Nhập kho' : 'Xuất kho'}
                </p>
                <p className="text-sm text-slate-500">{formatTime(txn.timestamp)}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
