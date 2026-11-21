'use client';

import { useState, useEffect } from 'react';
import { Lock, LogOut, User, KeyRound } from 'lucide-react';
import { ModelList } from '@/components/ModelList';
import { WarehouseList } from '@/components/WarehouseList';

const SESSION_KEY = 'finishing_stock_admin_auth';

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<'models' | 'warehouses'>('models');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState('Admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved === 'true') {
      setIsAuthenticated(true);
    }
    setCheckingAuth(false);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (username.trim().toLowerCase() === 'admin' && password === '888888') {
      sessionStorage.setItem(SESSION_KEY, 'true');
      setIsAuthenticated(true);
      setPassword('');
    } else {
      setError('Tài khoản hoặc mật khẩu không chính xác!');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsAuthenticated(false);
    setPassword('');
  };

  if (checkingAuth) {
    return null;
  }

  if (!isAuthenticated) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-soft">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Lock className="h-6 w-6" />
            </div>
            <p className="text-xs font-medium uppercase tracking-[0.24em] text-slate-500">Admin Panel</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">Đăng nhập quản trị</h1>
            <p className="mt-1 text-sm text-slate-600">
              Vui lòng đăng nhập tài khoản Admin để chỉnh sửa và thêm mới Model, Kho.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tài khoản</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-slate-900 focus:border-indigo-500 focus:outline-none"
                  placeholder="Admin"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Mật khẩu</label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-3 text-slate-900 focus:border-indigo-500 focus:outline-none"
                  placeholder="Nhập mật khẩu"
                  autoFocus
                  required
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-600 border border-rose-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
            >
              Đăng nhập
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section className="space-y-8">
        <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.24em] text-slate-500">Admin Panel</p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">Cấu hình hệ thống</h1>
              <p className="mt-2 max-w-2xl text-slate-600">Quản lý models, thuộc tính và kho hàng.</p>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất
            </button>
          </div>
        </header>

        <div className="rounded-3xl border border-slate-200 bg-white shadow-soft">
          <div className="border-b border-slate-200">
            <nav className="flex">
              <button
                onClick={() => setActiveTab('models')}
                className={`px-6 py-4 text-sm font-medium ${activeTab === 'models'
                    ? 'border-b-2 border-indigo-500 text-indigo-600'
                    : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                Quản lý Model
              </button>
              <button
                onClick={() => setActiveTab('warehouses')}
                className={`px-6 py-4 text-sm font-medium ${activeTab === 'warehouses'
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