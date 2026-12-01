'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, Filter, Download, Loader2, RotateCcw, Search, X, ChevronDown, Check } from 'lucide-react';
import { useStock, Transaction, getSixMonthsAgoISO } from '@/contexts/StockContext';
import { supabase } from '@/lib/supabaseClient';

const PAGE_SIZE = 10;
const CACHED_LIVE_LIMIT = 20; // 2 trang đầu (20 dòng) dùng trực tiếp từ bộ nhớ Realtime, tốn 0 byte Egress

export function TransactionHistory() {
  const { transactions: liveTransactions, totalTransactionsCount, warehouses, models } = useStock();

  const [page, setPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  // Các tiêu chí lọc lịch sử 6 tháng
  const [filterWarehouseId, setFilterWarehouseId] = useState('');
  const [filterModelId, setFilterModelId] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [filterType, setFilterType] = useState<'' | 'IN' | 'OUT'>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const modelDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(event.target as Node)) {
        setIsModelDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedModelObj = useMemo(
    () => models.find((m) => m.id === filterModelId),
    [models, filterModelId]
  );

  const filteredModelsForSelect = useMemo(() => {
    const keyword = modelSearch.trim().toLowerCase();
    if (!keyword) return models;
    return models.filter(
      (m) => m.name.toLowerCase().includes(keyword) || m.sku.toLowerCase().includes(keyword)
    );
  }, [models, modelSearch]);

  // State cho các trang tải từ Server (khi sang trang >= 3 hoặc khi bật bộ lọc)
  const [serverRows, setServerRows] = useState<Transaction[]>([]);
  const [filteredCount, setFilteredCount] = useState<number | null>(null);
  const [fetchingPage, setFetchingPage] = useState(false);
  const [exporting, setExporting] = useState(false);

  const hasActiveFilter = Boolean(filterWarehouseId || filterModelId || filterType || dateFrom || dateTo);

  // Kiểm tra xem trang hiện tại có thể lấy thẳng từ bộ đệm Realtime không (tiết kiệm 100% REST Egress)
  const canUseLiveCache = !hasActiveFilter && (page + 1) * PAGE_SIZE <= CACHED_LIVE_LIMIT;

  const whMap = useMemo(() => new Map(warehouses.map((w) => [w.id, w.name])), [warehouses]);
  const modelMap = useMemo(() => new Map(models.map((m) => [m.id, m.name])), [models]);

  // Giới hạn ngày tối thiểu cách đây 6 tháng cho ô chọn ngày
  const minSixMonthsDate = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 6);
    return d.toISOString().split('T')[0];
  }, []);

  const buildFilteredQuery = useCallback(
    (withCount: boolean) => {
      const sixMonthsAgo = getSixMonthsAgoISO();
      let query = supabase
        .from('transactions')
        .select(
          'id, warehouse_id, model_id, type, quantity, note, created_at',
          withCount ? { count: 'exact' } : undefined
        )
        .gte('created_at', sixMonthsAgo);

      if (filterWarehouseId) {
        query = query.eq('warehouse_id', filterWarehouseId);
      }
      if (filterModelId) {
        query = query.eq('model_id', filterModelId);
      }
      if (filterType) {
        query = query.eq('type', filterType);
      }
      if (dateFrom) {
        const startISO = new Date(`${dateFrom}T00:00:00`).toISOString();
        query = query.gte('created_at', startISO);
      }
      if (dateTo) {
        const endISO = new Date(`${dateTo}T23:59:59.999`).toISOString();
        query = query.lte('created_at', endISO);
      }

      return query.order('created_at', { ascending: false });
    },
    [filterWarehouseId, filterModelId, filterType, dateFrom, dateTo]
  );

  // Chỉ gọi Supabase khi người dùng bật bộ lọc hoặc sang trang > 2
  useEffect(() => {
    if (canUseLiveCache) {
      setFilteredCount(null);
      return;
    }

    let cancelled = false;
    const fetchServerPage = async () => {
      try {
        setFetchingPage(true);
        const from = page * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;

        const { data, count, error } = await buildFilteredQuery(true).range(from, to);
        if (error) throw error;
        if (cancelled) return;

        const mapped: Transaction[] = (data || []).map((row) => ({
          id: row.id,
          type: row.type as 'IN' | 'OUT',
          warehouseId: row.warehouse_id,
          warehouse: whMap.get(row.warehouse_id) || 'Kho đã xóa',
          modelId: row.model_id,
          model: modelMap.get(row.model_id) || 'Model đã xóa',
          quantity: row.quantity,
          note: row.note || undefined,
          timestamp: new Date(row.created_at)
        }));

        setServerRows(mapped);
        setFilteredCount(count ?? mapped.length);
      } catch (err) {
        console.error('Error fetching history page:', err);
      } finally {
        if (!cancelled) setFetchingPage(false);
      }
    };

    fetchServerPage();
    return () => {
      cancelled = true;
    };
  }, [canUseLiveCache, page, buildFilteredQuery, whMap, modelMap]);

  // Đưa về trang đầu khi đổi bộ lọc
  const resetFilters = () => {
    setFilterWarehouseId('');
    setFilterModelId('');
    setModelSearch('');
    setIsModelDropdownOpen(false);
    setFilterType('');
    setDateFrom('');
    setDateTo('');
    setPage(0);
  };

  // Xuất CSV theo bộ lọc hiện tại (chỉ tải khi người dùng chủ động bấm nút)
  const handleExportCSV = async () => {
    try {
      setExporting(true);
      const { data, error } = await buildFilteredQuery(false).limit(10000);
      if (error) throw error;

      const rows = data || [];
      const header = ['Thời gian', 'Loại', 'Kho', 'Model', 'Số lượng', 'Ghi chú'];
      const csvLines = [
        header.join(','),
        ...rows.map((r) => {
          const timeStr = new Date(r.created_at).toLocaleString('vi-VN');
          const typeStr = r.type === 'IN' ? 'Nhập kho' : 'Xuất kho';
          const whName = (whMap.get(r.warehouse_id) || '').replace(/"/g, '""');
          const modName = (modelMap.get(r.model_id) || '').replace(/"/g, '""');
          const qtyStr = r.type === 'IN' ? `+${r.quantity}` : `-${r.quantity}`;
          const noteStr = (r.note || '').replace(/"/g, '""');
          return `"${timeStr}","${typeStr}","${whName}","${modName}","${qtyStr}","${noteStr}"`;
        })
      ];

      // Thêm UTF-8 BOM để mở bằng Microsoft Excel hiển thị đúng tiếng Việt
      const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `lich-su-kho-6-thang-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error exporting CSV:', err);
      alert('Không thể xuất file CSV. Vui lòng thử lại.');
    } finally {
      setExporting(false);
    }
  };

  const activeTotal = hasActiveFilter ? (filteredCount ?? 0) : (filteredCount ?? totalTransactionsCount);
  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE));
  const displayedTransactions = canUseLiveCache
    ? liveTransactions.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
    : serverRows;

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);

    const exact = date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    if (minutes < 1) return `Vừa xong (${exact})`;
    if (minutes < 60) return `${minutes} phút trước (${exact})`;
    if (hours < 24) return `${hours} giờ trước (${exact})`;
    return exact;
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Lịch sử xuất nhập (6 tháng)</h2>
          <p className="text-sm text-slate-600">
            {activeTotal > 0
              ? `Hiển thị ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, activeTotal)} / ${activeTotal} giao dịch`
              : 'Chưa có giao dịch phù hợp trong 6 tháng gần nhất'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
              showFilters || hasActiveFilter
                ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            Bộ lọc {hasActiveFilter ? '• Đang bật' : ''}
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            disabled={exporting || activeTotal === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Tải lịch sử theo bộ lọc ra file CSV mở bằng Excel"
          >
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            Xuất Excel
          </button>

          {/* Pagination controls */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1.5 ml-auto sm:ml-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0 || fetchingPage}
                className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
                aria-label="Trang trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[3.5rem] text-center text-xs font-medium text-slate-600">
                {page + 1} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1 || fetchingPage}
                className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
                aria-label="Trang sau"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Thanh bộ lọc lịch sử 6 tháng */}
      {showFilters && (
        <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Kho hàng</label>
              <select
                value={filterWarehouseId}
                onChange={(e) => {
                  setFilterWarehouseId(e.target.value);
                  setPage(0);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Tất cả kho</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative" ref={modelDropdownRef}>
              <label className="mb-1 block text-xs font-medium text-slate-600">Model (Gõ tìm nhanh)</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={
                    isModelDropdownOpen
                      ? modelSearch
                      : selectedModelObj
                        ? `${selectedModelObj.name} (${selectedModelObj.sku})`
                        : modelSearch
                  }
                  onFocus={() => setIsModelDropdownOpen(true)}
                  onChange={(e) => {
                    setModelSearch(e.target.value);
                    if (filterModelId) {
                      setFilterModelId('');
                      setPage(0);
                    }
                    setIsModelDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (filteredModelsForSelect.length > 0) {
                        setFilterModelId(filteredModelsForSelect[0].id);
                        setModelSearch('');
                        setIsModelDropdownOpen(false);
                        setPage(0);
                      }
                    } else if (e.key === 'Escape') {
                      setIsModelDropdownOpen(false);
                    }
                  }}
                  placeholder="Gõ tên model / SKU..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-1.5 pl-8 pr-12 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
                />
                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                  {(filterModelId || modelSearch) && (
                    <button
                      type="button"
                      onClick={() => {
                        setFilterModelId('');
                        setModelSearch('');
                        setPage(0);
                        setIsModelDropdownOpen(true);
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      title="Xóa chọn model"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsModelDropdownOpen((prev) => !prev)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    title="Mở danh sách model"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {isModelDropdownOpen && (
                <div className="absolute left-0 z-30 mt-1 max-h-60 w-full min-w-[260px] overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setFilterModelId('');
                      setModelSearch('');
                      setIsModelDropdownOpen(false);
                      setPage(0);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                      !filterModelId
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>Tất cả model ({models.length})</span>
                    {!filterModelId && <Check className="h-3.5 w-3.5 text-indigo-600" />}
                  </button>

                  {filteredModelsForSelect.length === 0 ? (
                    <div className="px-3 py-3 text-center text-xs text-slate-500">
                      Không tìm thấy model khớp &ldquo;{modelSearch}&rdquo;
                    </div>
                  ) : (
                    filteredModelsForSelect.map((m) => {
                      const isSelected = m.id === filterModelId;
                      return (
                        <button
                          type="button"
                          key={m.id}
                          onClick={() => {
                            setFilterModelId(m.id);
                            setModelSearch('');
                            setIsModelDropdownOpen(false);
                            setPage(0);
                          }}
                          className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors ${
                            isSelected
                              ? 'bg-indigo-50 text-indigo-700 font-medium'
                              : 'text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <span className="font-medium text-slate-900">{m.name}</span>{' '}
                            <span className="text-xs text-slate-500">({m.sku})</span>
                          </div>
                          {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Loại giao dịch</label>
              <select
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value as '' | 'IN' | 'OUT');
                  setPage(0);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Nhập & Xuất</option>
                <option value="IN">Chỉ Nhập kho (+)</option>
                <option value="OUT">Chỉ Xuất kho (-)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Từ ngày</label>
              <input
                type="date"
                min={minSixMonthsDate}
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(0);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Đến ngày</label>
              <input
                type="date"
                min={minSixMonthsDate}
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(0);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {hasActiveFilter && (
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Xóa bộ lọc
              </button>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        {fetchingPage ? (
          <div className="flex items-center justify-center py-10 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
            <span className="text-sm">Đang tải trang lịch sử...</span>
          </div>
        ) : displayedTransactions.length === 0 ? (
          <div className="text-center py-8 text-slate-500">Chưa có giao dịch nào</div>
        ) : (
          displayedTransactions.map((txn) => (
            <div
              key={txn.id}
              className="flex items-center justify-between rounded-3xl border border-slate-200 bg-slate-50 p-4"
            >
              <div>
                <p className="font-medium text-slate-900">{txn.model}</p>
                <p className="text-sm text-slate-500">{txn.warehouse}</p>
                {txn.note && <p className="text-xs text-slate-400 mt-0.5 italic">{txn.note}</p>}
              </div>
              <div className="text-right">
                <p className={txn.type === 'IN' ? 'font-semibold text-emerald-600' : 'font-semibold text-rose-600'}>
                  {txn.type === 'IN' ? `+${txn.quantity}` : `-${txn.quantity}`}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">{txn.type === 'IN' ? 'Nhập kho' : 'Xuất kho'}</p>
                <p className="text-xs sm:text-sm text-slate-500">{formatTime(txn.timestamp)}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
