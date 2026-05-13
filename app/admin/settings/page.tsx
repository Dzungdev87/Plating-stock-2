'use client';

import { useState } from 'react';
import { ModelList } from '@/components/ModelList';
import { WarehouseList } from '@/components/WarehouseList';

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<'models' | 'warehouses'>('models');

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-8">
        <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-500">Admin Panel</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">Cấu hình hệ thống</h1>
              <p className="mt-2 max-w-2xl text-slate-600">Quản lý models, thuộc tính và kho hàng.</p>
            </div>
          </div>
        </header>

        <div className="rounded-3xl border border-slate-200 bg-white shadow-soft">
          <div className="border-b border-slate-200">
            <nav className="flex">
              <button
                onClick={() => setActiveTab('models')}
                className={`px-6 py-4 text-sm font-medium ${
                  activeTab === 'models'
                    ? 'border-b-2 border-indigo-500 text-indigo-600'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Quản lý Model
              </button>
              <button
                onClick={() => setActiveTab('warehouses')}
                className={`px-6 py-4 text-sm font-medium ${
                  activeTab === 'warehouses'
                    ? 'border-b-2 border-indigo-500 text-indigo-600'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Quản lý Kho
              </button>
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'models' && <ModelList />}
            {activeTab === 'warehouses' && <WarehouseList />}
          </div>
        </div>
      </section>
    </main>
  );
}