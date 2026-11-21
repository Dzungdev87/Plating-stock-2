'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

interface StockItem {
  model: string;
  sku: string;
  quantity: number;
  attributes: Record<string, string>;
}

interface Warehouse {
  id: string;
  name: string;
  code: string;
}

interface Model {
  id: string;
  name: string;
  sku: string;
  description?: string;
  attributes?: Record<string, unknown>;
}

interface Transaction {
  id: string;
  type: 'IN' | 'OUT';
  warehouse: string;
  model: string;
  quantity: number;
  note?: string;
  timestamp: Date;
}

interface StockContextType {
  warehouses: Warehouse[];
  models: Model[];
  stockData: Record<string, StockItem[]>;
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
  updateStock: (warehouseName: string, modelName: string, quantityChange: number) => Promise<void>;
  addTransaction: (transaction: Omit<Transaction, 'id' | 'timestamp'>) => Promise<void>;
  refreshData: () => Promise<void>;
}

const initialStockData: Record<string, StockItem[]> = {};

const initialWarehouses: Warehouse[] = [];

const initialModels: Model[] = [];

const StockContext = createContext<StockContextType | undefined>(undefined);

export function StockProvider({ children }: { children: ReactNode }) {
  const [stockData, setStockData] = useState<Record<string, StockItem[]>>(initialStockData);
  const [warehouses, setWarehouses] = useState<Warehouse[]>(initialWarehouses);
  const [models, setModels] = useState<Model[]>(initialModels);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all data from Supabase
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch warehouses
      const { data: warehousesData, error: warehousesError } = await supabase
        .from('warehouses')
        .select('*')
        .order('name');

      if (warehousesError) throw warehousesError;

      // Fetch models
      const { data: modelsData, error: modelsError } = await supabase
        .from('models')
        .select('*')
        .order('name');

      if (modelsError) throw modelsError;

      // Fetch stocks
      const { data: stocksData, error: stocksError } = await supabase
        .from('stocks')
        .select(`
          *,
          warehouses!inner(name),
          models!inner(name, sku, attributes)
        `);

      if (stocksError) throw stocksError;

      // Fetch recent transactions
      const { data: transactionsData, error: transactionsError } = await supabase
        .from('transactions')
        .select(`
          *,
          warehouses!inner(name),
          models!inner(name)
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      if (transactionsError) throw transactionsError;

      // Update state
      setWarehouses(warehousesData || []);
      setModels(modelsData || []);

      // Transform stocks data
      const transformedStockData: Record<string, StockItem[]> = {};
      (warehousesData || []).forEach(warehouse => {
        transformedStockData[warehouse.name] = [];
      });

      (stocksData || []).forEach(stock => {
        const warehouseName = stock.warehouses.name;
        const modelData = stock.models;

        if (transformedStockData[warehouseName]) {
          transformedStockData[warehouseName].push({
            model: modelData.name,
            sku: modelData.sku,
            quantity: stock.quantity,
            attributes: modelData.attributes as Record<string, string> || {}
          });
        }
      });

      setStockData(transformedStockData);

      // Transform transactions data
      const transformedTransactions: Transaction[] = (transactionsData || []).map(t => ({
        id: t.id,
        type: t.type,
        warehouse: t.warehouses.name,
        model: t.models.name,
        quantity: t.quantity,
        note: t.note,
        timestamp: new Date(t.created_at)
      }));

      setTransactions(transformedTransactions);

    } catch (err) {
      console.error('Error fetching data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  // Refresh data function
  const refreshData = async () => {
    await fetchData();
  };

  // Update stock function
  const updateStock = async (warehouseName: string, modelName: string, quantityChange: number) => {
    try {
      // Find warehouse and model IDs
      const warehouse = warehouses.find(w => w.name === warehouseName);
      const model = models.find(m => m.name === modelName);

      if (!warehouse || !model) {
        throw new Error('Warehouse or model not found');
      }

      // Get current stock
      const { data: currentStock, error: fetchError } = await supabase
        .from('stocks')
        .select('quantity')
        .eq('warehouse_id', warehouse.id)
        .eq('model_id', model.id)
        .single();

      if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 = no rows returned
        throw fetchError;
      }

      const currentQuantity = currentStock?.quantity || 0;
      const newQuantity = Math.max(0, currentQuantity + quantityChange);

      // Upsert stock
      const { error: upsertError } = await supabase
        .from('stocks')
        .upsert({
          warehouse_id: warehouse.id,
          model_id: model.id,
          quantity: newQuantity,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'warehouse_id,model_id'
        });

      if (upsertError) throw upsertError;

      // Update local state
      setStockData(prev => ({
        ...prev,
        [warehouseName]: prev[warehouseName].map(item =>
          item.model === modelName
            ? { ...item, quantity: newQuantity }
            : item
        )
      }));

    } catch (err) {
      console.error('Error updating stock:', err);
      throw err;
    }
  };

  // Add transaction function
  const addTransaction = async (transactionData: Omit<Transaction, 'id' | 'timestamp'>) => {
    try {
      // Find warehouse and model IDs
      const warehouse = warehouses.find(w => w.name === transactionData.warehouse);
      const model = models.find(m => m.name === transactionData.model);

      if (!warehouse || !model) {
        throw new Error('Warehouse or model not found');
      }

      // Insert transaction
      const { data: newTransaction, error: insertError } = await supabase
        .from('transactions')
        .insert({
          warehouse_id: warehouse.id,
          model_id: model.id,
          type: transactionData.type,
          quantity: transactionData.quantity,
          note: transactionData.note
        })
        .select(`
          *,
          warehouses!inner(name),
          models!inner(name)
        `)
        .single();

      if (insertError) throw insertError;

      // Update local state
      const localTransaction: Transaction = {
        id: newTransaction.id,
        type: newTransaction.type,
        warehouse: newTransaction.warehouses.name,
        model: newTransaction.models.name,
        quantity: newTransaction.quantity,
        note: newTransaction.note,
        timestamp: new Date(newTransaction.created_at)
      };

      setTransactions(prev => [localTransaction, ...prev.slice(0, 49)]); // Keep only 50 most recent

    } catch (err) {
      console.error('Error adding transaction:', err);
      throw err;
    }
  };

  // Fetch data on mount + Realtime subscription
  useEffect(() => {
    fetchData();

    // Subscribe realtime: khi stocks hoặc transactions thay đổi thì fetch lại
    const channel = supabase
      .channel('plating-stock-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stocks' },
        () => { fetchData(); }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transactions' },
        () => { fetchData(); }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <StockContext.Provider value={{
      warehouses,
      models,
      stockData,
      transactions,
      loading,
      error,
      updateStock,
      addTransaction,
      refreshData
    }}>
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