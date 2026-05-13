import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: false,
    detectSessionInUrl: false
  }
});

export type Warehouse = {
  id: string;
  name: string;
  code: string;
};

export type Model = {
  id: string;
  name: string;
  sku: string;
  description?: string;
  attributes?: Record<string, unknown>;
};

export type StockItem = {
  id: string;
  warehouse_id: string;
  model_id: string;
  quantity: number;
};

export type TransactionRecord = {
  id: string;
  warehouse_id: string;
  model_id: string;
  type: 'IN' | 'OUT';
  quantity: number;
  note?: string;
  created_at: string;
};
