import type { Metadata } from 'next';
import { TransactionForm } from '@/components/TransactionForm';

export const metadata: Metadata = {
  title: 'Giao dịch xuất nhập',
  description: 'Thực hiện giao dịch xuất nhập kho'
};

export default function TransactionsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-8">
        <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-500">Transactions</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">Xuất nhập kho</h1>
              <p className="mt-2 max-w-2xl text-slate-600">Thực hiện giao dịch nhập hoặc xuất hàng từ kho.</p>
            </div>
          </div>
        </header>

        <TransactionForm />
      </section>
    </main>
  );
}