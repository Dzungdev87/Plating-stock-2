'use client';

import { createContext, useContext, useState, ReactNode, useEffect, useRef, useCallback } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';

export interface StockItem {
  model: string;
  sku: string;
  quantity: number;
  attributes: Record<string, string>;
}

export interface Warehouse {
  id: string;
  name: string;
  code: string;
}

export interface Model {
  id: string;
  name: string;
  sku: string;
  description?: string;
  attributes?: Record<string, string>;
}

export interface Transaction {
  id: string;
  type: 'IN' | 'OUT';
  warehouse: string;
  warehouseId: string;
  model: string;
  modelId: string;
  quantity: number;
  note?: string;
  timestamp: Date;
}

interface RawStockRow {
  warehouse_id: string;
  model_id: string;
  quantity: number;
}

interface RawTransactionRow {
  id: string;
  warehouse_id: string;
  model_id: string;
  type: 'IN' | 'OUT';
  quantity: number;
  note?: string | null;
  created_at: string;
}

interface StockContextType {
  warehouses: Warehouse[];
  models: Model[];
  stockData: Record<string, StockItem[]>;
  transactions: Transaction[];
  totalTransactionsCount: number;
  loading: boolean;
  error: string | null;
  updateStock: (warehouseName: string, modelName: string, quantityChange: number) => Promise<void>;
  addTransaction: (transaction: {
    type: 'IN' | 'OUT';
    warehouse: string;
    model: string;
    quantity: number;
    note?: string;
  }) => Promise<void>;
  refreshData: () => Promise<void>;
  syncCatalogState: (nextWarehouses?: Warehouse[], nextModels?: Model[]) => void;
}

const INITIAL_TRANSACTIONS_LIMIT = 20;
const HIDDEN_TAB_SLEEP_MS = 2 * 60 * 1000; // Tự ngắt Realtime sau 2 phút ẩn tab để tiết kiệm Egress

export function getSixMonthsAgoISO(): string {
  const date = new Date();
  date.setMonth(date.getMonth() - 6);
  return date.toISOString();
}

const StockContext = createContext<StockContextType | undefined>(undefined);

export function StockProvider({ children }: { children: ReactNode }) {
  const [stockData, setStockData] = useState<Record<string, StockItem[]>>({});
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalTransactionsCount, setTotalTransactionsCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Refs giữ bản đồ tra cứu mới nhất cho sự kiện Realtime mà không cần tải lại bảng models/warehouses
  const warehousesRef = useRef<Warehouse[]>([]);
  const modelsRef = useRef<Model[]>([]);
  const rawStocksRef = useRef<RawStockRow[]>([]);

  // Quản lý kênh Realtime & chế độ ngủ khi ẩn tab
  const channelRef = useRef<RealtimeChannel | null>(null);
  const sleepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isSleepingRef = useRef<boolean>(false);

  const buildStockMap = useCallback(
    (whList: Warehouse[], modelList: Model[], stockRows: RawStockRow[]): Record<string, StockItem[]> => {
      const whById = new Map(whList.map((w) => [w.id, w]));
      const modelById = new Map(modelList.map((m) => [m.id, m]));

      const grouped: Record<string, StockItem[]> = {};
      whList.forEach((w) => {
        grouped[w.name] = [];
      });

      stockRows.forEach((row) => {
        const wh = whById.get(row.warehouse_id);
        const mod = modelById.get(row.model_id);
        if (wh && mod && grouped[wh.name]) {
          grouped[wh.name].push({
            model: mod.name,
            sku: mod.sku,
            quantity: row.quantity,
            attributes: (mod.attributes as Record<string, string>) || {}
          });
        }
      });

      return grouped;
    },
    []
  );

  const mapRawTransactions = useCallback(
    (rows: RawTransactionRow[], whList: Warehouse[], modelList: Model[]): Transaction[] => {
      const whById = new Map(whList.map((w) => [w.id, w]));
      const modelById = new Map(modelList.map((m) => [m.id, m]));

      return rows.map((t) => ({
        id: t.id,
        type: t.type,
        warehouseId: t.warehouse_id,
        warehouse: whById.get(t.warehouse_id)?.name || 'Kho đã xóa',
        modelId: t.model_id,
        model: modelById.get(t.model_id)?.name || 'Model đã xóa',
        quantity: t.quantity,
        note: t.note || undefined,
        timestamp: new Date(t.created_at)
      }));
    },
    []
  );

  // Tải lần đầu: lấy danh mục + tồn kho + 20 giao dịch mới nhất (KHÔNG JOIN thừa để giảm 70% kích thước JSON)
  const fetchInitialData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const sixMonthsAgo = getSixMonthsAgoISO();

      const [warehousesRes, modelsRes, stocksRes, transactionsRes] = await Promise.all([
        supabase.from('warehouses').select('id, name, code').order('name'),
        supabase.from('models').select('id, name, sku, description, attributes').order('name'),
        supabase.from('stocks').select('warehouse_id, model_id, quantity'),
        supabase
          .from('transactions')
          .select('id, warehouse_id, model_id, type, quantity, note, created_at', { count: 'exact' })
          .gte('created_at', sixMonthsAgo)
          .order('created_at', { ascending: false })
          .range(0, INITIAL_TRANSACTIONS_LIMIT - 1)
      ]);

      if (warehousesRes.error) throw warehousesRes.error;
      if (modelsRes.error) throw modelsRes.error;
      if (stocksRes.error) throw stocksRes.error;
      if (transactionsRes.error) throw transactionsRes.error;

      const whList = (warehousesRes.data || []) as Warehouse[];
      const modelList = ((modelsRes.data || []) as Model[]).map((m) => ({
        ...m,
        attributes: (m.attributes as Record<string, string>) || {}
      }));
      const stockRows = (stocksRes.data || []) as RawStockRow[];
      const txnRows = (transactionsRes.data || []) as RawTransactionRow[];

      warehousesRef.current = whList;
      modelsRef.current = modelList;
      rawStocksRef.current = stockRows;

      setWarehouses(whList);
      setModels(modelList);
      setStockData(buildStockMap(whList, modelList, stockRows));
      setTransactions(mapRawTransactions(txnRows, whList, modelList));
      setTotalTransactionsCount(transactionsRes.count ?? txnRows.length);
    } catch (err) {
      console.error('Error fetching initial data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [buildStockMap, mapRawTransactions]);

  // Đồng bộ nhẹ khi bật lại tab sau thời gian ngủ (KHÔNG tải lại models & warehouses, KHÔNG bật loading nháy màn hình)
  const syncDynamicData = useCallback(async () => {
    try {
      const sixMonthsAgo = getSixMonthsAgoISO();
      const [stocksRes, transactionsRes] = await Promise.all([
        supabase.from('stocks').select('warehouse_id, model_id, quantity'),
        supabase
          .from('transactions')
          .select('id, warehouse_id, model_id, type, quantity, note, created_at', { count: 'exact' })
          .gte('created_at', sixMonthsAgo)
          .order('created_at', { ascending: false })
          .range(0, INITIAL_TRANSACTIONS_LIMIT - 1)
      ]);

      if (stocksRes.error || transactionsRes.error) return;

      const stockRows = (stocksRes.data || []) as RawStockRow[];
      const txnRows = (transactionsRes.data || []) as RawTransactionRow[];

      rawStocksRef.current = stockRows;
      setStockData(buildStockMap(warehousesRef.current, modelsRef.current, stockRows));
      setTransactions(mapRawTransactions(txnRows, warehousesRef.current, modelsRef.current));
      if (transactionsRes.count !== null) {
        setTotalTransactionsCount(transactionsRes.count);
      }
    } catch (err) {
      console.error('Error syncing dynamic data:', err);
    }
  }, [buildStockMap, mapRawTransactions]);

  // Đồng bộ danh mục khi Admin thêm/sửa/xóa Kho hoặc Model mà không cần gọi lại API từ đầu
  const syncCatalogState = useCallback(
    (nextWarehouses?: Warehouse[], nextModels?: Model[]) => {
      const whList = nextWarehouses ?? warehousesRef.current;
      const modelList = nextModels ?? modelsRef.current;

      warehousesRef.current = whList;
      modelsRef.current = modelList;

      if (nextWarehouses) setWarehouses(whList);
      if (nextModels) setModels(modelList);

      setStockData(buildStockMap(whList, modelList, rawStocksRef.current));
    },
    [buildStockMap]
  );

  // Áp dụng trực tiếp thay đổi bảng stocks từ gói tin Realtime payload (Tốn 0 KB REST Egress)
  const applyRealtimeStockChange = useCallback(
    (eventType: string, newRow: Partial<RawStockRow>, oldRow: Partial<RawStockRow>) => {
      let updated = [...rawStocksRef.current];

      if (eventType === 'DELETE') {
        if (!oldRow.warehouse_id || !oldRow.model_id) return;
        updated = updated.filter(
          (r) => !(r.warehouse_id === oldRow.warehouse_id && r.model_id === oldRow.model_id)
        );
      } else if (newRow.warehouse_id && newRow.model_id && typeof newRow.quantity === 'number') {
        const idx = updated.findIndex(
          (r) => r.warehouse_id === newRow.warehouse_id && r.model_id === newRow.model_id
        );
        if (idx >= 0) {
          updated[idx] = {
            warehouse_id: newRow.warehouse_id,
            model_id: newRow.model_id,
            quantity: newRow.quantity
          };
        } else {
          updated.push({
            warehouse_id: newRow.warehouse_id,
            model_id: newRow.model_id,
            quantity: newRow.quantity
          });
        }
      } else {
        return;
      }

      rawStocksRef.current = updated;
      setStockData(buildStockMap(warehousesRef.current, modelsRef.current, updated));
    },
    [buildStockMap]
  );

  // Áp dụng trực tiếp giao dịch mới từ gói tin Realtime payload (Tốn 0 KB REST Egress, chống trùng ID)
  const applyRealtimeTransactionChange = useCallback(
    (eventType: string, newRow: Partial<RawTransactionRow>, oldRow: Partial<RawTransactionRow>) => {
      if (eventType === 'INSERT' && newRow.id && newRow.warehouse_id && newRow.model_id && newRow.type) {
        const mapped = mapRawTransactions(
          [
            {
              id: newRow.id,
              warehouse_id: newRow.warehouse_id,
              model_id: newRow.model_id,
              type: newRow.type,
              quantity: newRow.quantity ?? 0,
              note: newRow.note,
              created_at: newRow.created_at || new Date().toISOString()
            }
          ],
          warehousesRef.current,
          modelsRef.current
        )[0];

        setTransactions((prev) => {
          if (prev.some((t) => t.id === mapped.id)) {
            return prev; // Đã được thêm ở tab hiện tại -> bỏ qua không nhân đôi
          }
          setTotalTransactionsCount((c) => c + 1);
          return [mapped, ...prev].slice(0, INITIAL_TRANSACTIONS_LIMIT);
        });
      } else if (eventType === 'DELETE' && oldRow.id) {
        setTransactions((prev) => {
          const exists = prev.some((t) => t.id === oldRow.id);
          if (exists) {
            setTotalTransactionsCount((c) => Math.max(0, c - 1));
          }
          return prev.filter((t) => t.id !== oldRow.id);
        });
      }
    },
    [mapRawTransactions]
  );

  const subscribeRealtime = useCallback(() => {
    if (channelRef.current) return;

    const channel = supabase
      .channel('plating-stock-realtime-optimized')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stocks' },
        (payload) => {
          applyRealtimeStockChange(
            payload.eventType,
            (payload.new || {}) as Partial<RawStockRow>,
            (payload.old || {}) as Partial<RawStockRow>
          );
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transactions' },
        (payload) => {
          applyRealtimeTransactionChange(
            payload.eventType,
            (payload.new || {}) as Partial<RawTransactionRow>,
            (payload.old || {}) as Partial<RawTransactionRow>
          );
        }
      )
      .subscribe();

    channelRef.current = channel;
    isSleepingRef.current = false;
  }, [applyRealtimeStockChange, applyRealtimeTransactionChange]);

  const unsubscribeRealtime = useCallback(() => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
  }, []);

  // Khởi tạo dữ liệu + Quản lý tự ngắt Realtime khi ẩn tab quá 2 phút (Phương án 3)
  useEffect(() => {
    fetchInitialData();
    subscribeRealtime();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (!sleepTimerRef.current) {
          sleepTimerRef.current = setTimeout(() => {
            unsubscribeRealtime();
            isSleepingRef.current = true;
            sleepTimerRef.current = null;
          }, HIDDEN_TAB_SLEEP_MS);
        }
      } else if (document.visibilityState === 'visible') {
        if (sleepTimerRef.current) {
          clearTimeout(sleepTimerRef.current);
          sleepTimerRef.current = null;
        }
        if (isSleepingRef.current) {
          subscribeRealtime();
          syncDynamicData();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (sleepTimerRef.current) {
        clearTimeout(sleepTimerRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      unsubscribeRealtime();
    };
  }, [fetchInitialData, subscribeRealtime, unsubscribeRealtime, syncDynamicData]);

  const refreshData = async () => {
    await fetchInitialData();
  };

  // Cập nhật tồn kho tối ưu Egress (không trả về body dư thừa)
  const updateStock = async (warehouseName: string, modelName: string, quantityChange: number) => {
    const warehouse = warehousesRef.current.find((w) => w.name === warehouseName);
    const model = modelsRef.current.find((m) => m.name === modelName);

    if (!warehouse || !model) {
      throw new Error('Kho hoặc model không tồn tại');
    }

    const { data: currentStock, error: fetchError } = await supabase
      .from('stocks')
      .select('quantity')
      .eq('warehouse_id', warehouse.id)
      .eq('model_id', model.id)
      .maybeSingle();

    if (fetchError) throw fetchError;

    const currentQuantity = currentStock?.quantity || 0;
    const newQuantity = Math.max(0, currentQuantity + quantityChange);

    const { error: upsertError } = await supabase
      .from('stocks')
      .upsert(
        {
          warehouse_id: warehouse.id,
          model_id: model.id,
          quantity: newQuantity,
          updated_at: new Date().toISOString()
        },
        { onConflict: 'warehouse_id,model_id' }
      );

    if (upsertError) throw upsertError;

    // Cập nhật ngay tại máy hiện tại (bao gồm cả trường hợp model lần đầu nhập vào kho)
    applyRealtimeStockChange(
      'UPDATE',
      { warehouse_id: warehouse.id, model_id: model.id, quantity: newQuantity },
      {}
    );
  };

  // Thêm lịch sử giao dịch tối ưu Egress (chỉ select id, created_at thay vì JOIN lại bảng kho & model)
  const addTransaction = async (transactionData: {
    type: 'IN' | 'OUT';
    warehouse: string;
    model: string;
    quantity: number;
    note?: string;
  }) => {
    const warehouse = warehousesRef.current.find((w) => w.name === transactionData.warehouse);
    const model = modelsRef.current.find((m) => m.name === transactionData.model);

    if (!warehouse || !model) {
      throw new Error('Kho hoặc model không tồn tại');
    }

    const { data: inserted, error: insertError } = await supabase
      .from('transactions')
      .insert({
        warehouse_id: warehouse.id,
        model_id: model.id,
        type: transactionData.type,
        quantity: transactionData.quantity,
        note: transactionData.note
      })
      .select('id, created_at')
      .single();

    if (insertError) throw insertError;

    const localTransaction: Transaction = {
      id: inserted.id,
      type: transactionData.type,
      warehouse: warehouse.name,
      warehouseId: warehouse.id,
      model: model.name,
      modelId: model.id,
      quantity: transactionData.quantity,
      note: transactionData.note,
      timestamp: new Date(inserted.created_at)
    };

    setTransactions((prev) => {
      if (prev.some((t) => t.id === localTransaction.id)) {
        return prev;
      }
      setTotalTransactionsCount((c) => c + 1);
      return [localTransaction, ...prev].slice(0, INITIAL_TRANSACTIONS_LIMIT);
    });
  };

  return (
    <StockContext.Provider
      value={{
        warehouses,
        models,
        stockData,
        transactions,
        totalTransactionsCount,
        loading,
        error,
        updateStock,
        addTransaction,
        refreshData,
        syncCatalogState
      }}
    >
      {children}
    </StockContext.Provider>
  );
}

export function useStock() {
  const context = useContext(StockContext);
  if (context === undefined) {
    throw new Error('useStock must be used within a StockProvider');
  }
  return context;
}
