'use client';

import { useState } from 'react';
import { Plus, Edit, Trash2, Loader2 } from 'lucide-react';
import { WarehouseForm } from './WarehouseForm';
import { supabase } from '@/lib/supabaseClient';
import { useStock } from '@/contexts/StockContext';

export function WarehouseList() {
  const { warehouses, loading: contextLoading, error: contextError, syncCatalogState, refreshData } = useStock();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mutating, setMutating] = useState(false);

  const loading = contextLoading || mutating;
  const error = contextError;

  const handleAdd = () => {
    setIsAdding(true);
  };

  const handleEdit = (id: string) => {
    setEditingId(id);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa kho này? Tất cả dữ liệu giao dịch liên quan cũng sẽ bị xóa.')) return;

    try {
      setMutating(true);
      
      // Xóa các giao dịch liên quan trước (do schema chưa có ON DELETE CASCADE cho transactions)
      const { error: transError } = await supabase
        .from('transactions')
        .delete()
        .eq('warehouse_id', id);
      
      if (transError) {
        console.error('Error deleting transactions:', transError);
        throw transError;
      }

      // Xóa kho (stocks sẽ tự động xóa do có ON DELETE CASCADE trong schema)
      const { error } = await supabase
        .from('warehouses')
        .delete()
        .eq('id', id);

      if (error) throw error;
      syncCatalogState(warehouses.filter(w => w.id !== id), undefined);
    } catch (err: any) {
      console.error('Full error details:', err);
      const errorMessage = err.message || err.details || (typeof err === 'string' ? err : 'Unknown error');
      alert('Lỗi khi xóa kho: ' + errorMessage);
    } finally {
      setMutating(false);
    }
  };

  const handleSubmitForm = async (data: { name: string; code: string }) => {
    try {
      if (editingId) {
        // Update existing warehouse
        const { error } = await supabase
          .from('warehouses')
          .update({
            name: data.name,
            code: data.code
          })
          .eq('id', editingId);

        if (error) throw error;

        syncCatalogState(
          warehouses.map(w =>
            w.id === editingId
              ? { ...w, ...data }
              : w
          ),
          undefined
        );
        setEditingId(null);
      } else {
        // Add new warehouse
        const { data: newWarehouse, error } = await supabase
          .from('warehouses')
          .insert({
            name: data.name,
            code: data.code
          })
          .select('id, name, code')
          .single();

        if (error) throw error;

        syncCatalogState([...warehouses, newWarehouse], undefined);
        setIsAdding(false);
      }
    } catch (err: any) {
      console.error('Submit error:', err);
      const errorMessage = err.message || err.details || 'Unknown error';
      alert('Lỗi khi lưu kho: ' + errorMessage);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <span>Đang tải...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8 text-red-600">
        Lỗi: {error}
        <button
          onClick={refreshData}
          className="ml-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-900">Danh sách Kho</h2>
        <button
          onClick={handleAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Thêm Kho
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {warehouses.map((warehouse) => (
          <div key={warehouse.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-medium text-slate-900">{warehouse.name}</h3>
                <p className="text-sm text-slate-500">Code: {warehouse.code}</p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(warehouse.id)}
                  className="rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(warehouse.id)}
                  className="rounded p-1 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {(isAdding || editingId) && (
        <WarehouseForm
          onClose={() => {
            setIsAdding(false);
            setEditingId(null);
          }}
          onSubmit={handleSubmitForm}
          initialData={
            editingId
              ? (() => {
                  const warehouse = warehouses.find(w => w.id === editingId);
                  return warehouse ? {
                    name: warehouse.name,
                    code: warehouse.code
                  } : undefined;
                })()
              : undefined
          }
        />
      )}
    </div>
  );
}