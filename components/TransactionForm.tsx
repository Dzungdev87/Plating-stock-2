'use client';

import { useState } from 'react';
import { Package, ArrowUp, ArrowDown, Loader2 } from 'lucide-react';
import { useStock } from '@/contexts/StockContext';
import { useToast } from '@/components/ToastProvider';

export function TransactionForm() {
  const { warehouses, models, stockData, updateStock, addTransaction } = useStock();
  const { addToast } = useToast();
  const [transactionType, setTransactionType] = useState<'IN' | 'OUT'>('IN');
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedWarehouse || !selectedModel || !quantity) {
      addToast('error', 'Vui lòng điền đầy đủ thông tin');
      return;
    }

    const qty = parseInt(quantity);
    if (qty <= 0) {
      addToast('error', 'Số lượng phải lớn hơn 0');
      return;
    }

    setIsLoading(true);

    try {
      const warehouse = warehouses.find(w => w.id === selectedWarehouse);
      const model = models.find(m => m.id === selectedModel);

      if (!warehouse || !model) {
        throw new Error('Kho hoặc model không tồn tại');
      }

      // Check stock for OUT transactions
      if (transactionType === 'OUT') {
        const currentStock = stockData[warehouse.name]?.find(item => item.model === model.name)?.quantity || 0;
        if (currentStock < qty) {
          throw new Error(`Không đủ hàng trong kho. Tồn kho hiện tại: ${currentStock}`);
        }
      }

      // Update stock in database
      const quantityChange = transactionType === 'IN' ? qty : -qty;
      await updateStock(warehouse.name, model.name, quantityChange);

      // Add transaction record
      await addTransaction({
        type: transactionType,
        warehouse: warehouse.name,
        model: model.name,
        quantity: qty,
        note: note || undefined
      });

      // Success notification
      addToast('success', `${transactionType === 'IN' ? 'Nhập' : 'Xuất'} ${qty} ${model.name} vào ${warehouse.name} thành công!`);

      // Reset form
      setQuantity('');
      setNote('');

    } catch (error) {
      addToast('error', error instanceof Error ? error.message : 'Có lỗi xảy ra');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-slate-900">Giao dịch xuất/nhập</h2>
        <p className="text-sm text-slate-600">Thực hiện giao dịch kho</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Transaction Type */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Loại giao dịch
          </label>
          <div className="flex gap-4">
            <label className="flex items-center">
              <input
                type="radio"
                name="type"
                value="IN"
                checked={transactionType === 'IN'}
                onChange={(e) => setTransactionType(e.target.value as 'IN')}
                className="mr-2"
              />
              <ArrowDown className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-sm">Nhập kho</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="type"
                value="OUT"
                checked={transactionType === 'OUT'}
                onChange={(e) => setTransactionType(e.target.value as 'OUT')}
                className="mr-2"
              />
              <ArrowUp className="h-4 w-4 text-red-600 mr-1" />
              <span className="text-sm">Xuất kho</span>
            </label>
          </div>
        </div>

        {/* Warehouse Selection */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Chọn kho
          </label>
          <select
            value={selectedWarehouse}
            onChange={(e) => setSelectedWarehouse(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
            required
          >
            <option value="">Chọn kho...</option>
            {warehouses.map((warehouse) => (
              <option key={warehouse.id} value={warehouse.id}>
                {warehouse.name} ({warehouse.code})
              </option>
            ))}
          </select>
        </div>

        {/* Model Selection */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Chọn model
          </label>
          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
            required
          >
            <option value="">Chọn model...</option>
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} ({model.sku})
              </option>
            ))}
          </select>
        </div>

        {/* Quantity */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Số lượng
          </label>
          <input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            min="1"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
            placeholder="Nhập số lượng..."
            required
          />
        </div>

        {/* Note */}
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Ghi chú (tùy chọn)
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
            placeholder="Nhập ghi chú..."
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Package className="h-4 w-4" />
          )}
          {isLoading ? 'Đang xử lý...' : (transactionType === 'IN' ? 'Nhập kho' : 'Xuất kho')}
        </button>
      </form>
    </section>
  );
}