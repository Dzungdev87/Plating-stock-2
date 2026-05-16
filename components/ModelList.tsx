'use client';

import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Loader2 } from 'lucide-react';
import { ModelForm } from './ModelForm';
import { supabase } from '@/lib/supabaseClient';

interface Model {
  id: string;
  name: string;
  sku: string;
  description?: string;
  attributes: Record<string, string>;
}

export function ModelList() {
  const [models, setModels] = useState<Model[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch models from Supabase
  const fetchModels = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('models')
        .select('*')
        .order('name');

      if (error) throw error;
      setModels(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch models');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModels();
  }, []);

  const handleAdd = () => {
    setIsAdding(true);
  };

  const handleEdit = (id: string) => {
    setEditingId(id);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa model này? Tất cả dữ liệu giao dịch liên quan cũng sẽ bị xóa.')) return;

    try {
      setLoading(true);
      
      // Xóa các giao dịch liên quan trước (do schema chưa có ON DELETE CASCADE cho transactions)
      const { error: transError } = await supabase
        .from('transactions')
        .delete()
        .eq('model_id', id);
      
      if (transError) {
        console.error('Error deleting transactions:', transError);
        throw transError;
      }

      // Xóa model (stocks sẽ tự động xóa do có ON DELETE CASCADE trong schema)
      const { error } = await supabase
        .from('models')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setModels(models.filter(m => m.id !== id));
    } catch (err: any) {
      console.error('Full error details:', err);
      const errorMessage = err.message || err.details || (typeof err === 'string' ? err : 'Unknown error');
      alert('Lỗi khi xóa model: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitForm = async (data: { name: string; sku: string; description: string; attributes: Record<string, string> }) => {
    try {
      if (editingId) {
        // Update existing model
        const { error } = await supabase
          .from('models')
          .update({
            name: data.name,
            sku: data.sku,
            description: data.description,
            attributes: data.attributes
          })
          .eq('id', editingId);

        if (error) throw error;

        setModels(models.map(m =>
          m.id === editingId
            ? { ...m, ...data }
            : m
        ));
        setEditingId(null);
      } else {
        // Add new model
        const { data: newModel, error } = await supabase
          .from('models')
          .insert({
            name: data.name,
            sku: data.sku,
            description: data.description,
            attributes: data.attributes
          })
          .select()
          .single();

        if (error) throw error;

        setModels([...models, newModel]);
        setIsAdding(false);
      }
    } catch (err: any) {
      console.error('Submit error:', err);
      const errorMessage = err.message || err.details || 'Unknown error';
      alert('Lỗi khi lưu model: ' + errorMessage);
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
          onClick={fetchModels}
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
        <h2 className="text-xl font-semibold text-slate-900">Danh sách Model</h2>
        <button
          onClick={handleAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Thêm Model
        </button>
      </div>

      <div className="grid gap-4">
        {models.map((model) => (
          <div key={model.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-medium text-slate-900">{model.name}</h3>
                <p className="text-sm text-slate-500">SKU: {model.sku}</p>
                {model.description && (
                  <p className="mt-1 text-sm text-slate-600">{model.description}</p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(model.attributes).map(([key, value]) => (
                    <span
                      key={key}
                      className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-800"
                    >
                      {key}: {value}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(model.id)}
                  className="rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(model.id)}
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
        <ModelForm
          onClose={() => {
            setIsAdding(false);
            setEditingId(null);
          }}
          onSubmit={handleSubmitForm}
          initialData={
            editingId
              ? (() => {
                  const model = models.find(m => m.id === editingId);
                  return model ? {
                    name: model.name,
                    sku: model.sku,
                    description: model.description || '',
                    attributes: model.attributes
                  } : undefined;
                })()
              : undefined
          }
        />
      )}
    </div>
  );
}