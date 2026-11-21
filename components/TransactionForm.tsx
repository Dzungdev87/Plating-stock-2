'use client';

import { useState, useRef, useEffect } from 'react';
import { Package, ArrowUp, ArrowDown, Loader2, Search, X, Check, ChevronDown } from 'lucide-react';
import { useStock } from '@/contexts/StockContext';
import { useToast } from '@/components/ToastProvider';

export function TransactionForm() {
  const { warehouses, models, stockData, updateStock, addTransaction } = useStock();
  const { addToast } = useToast();
  const [transactionType, setTransactionType] = useState<'IN' | 'OUT'>('IN');
  const [selectedWarehouse, setSelectedWarehouse] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsModelDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedWarehouseObj = warehouses.find(w => w.id === selectedWarehouse);
  const selectedModelObj = models.find(m => m.id === selectedModel);

  const filteredModels = models.filter((model) => {
    const keyword = modelSearch.trim().toLowerCase();
    if (!keyword) return true;
    return (
      model.name.toLowerCase().includes(keyword) ||
      model.sku.toLowerCase().includes(keyword)
    );
  });

  const getModelStockInSelectedWarehouse = (modelName: string) => {
    if (!selectedWarehouseObj) return null;
    return stockData[selectedWarehouseObj.name]?.find(item => item.model === modelName)?.quantity ?? 0;
  };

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

        {/* Model Selection (Searchable Combobox) */}
        <div ref={dropdownRef} className="relative">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Chọn model
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={
                isModelDropdownOpen
                  ? modelSearch
                  : selectedModelObj
                    ? `${selectedModelObj.name} (${selectedModelObj.sku})`
                    : modelSearch
              }
              onFocus={() => {
                setIsModelDropdownOpen(true);
              }}
              onChange={(e) => {
                setModelSearch(e.target.value);
                setSelectedModel('');
                setIsModelDropdownOpen(true);
              }}
              placeholder="Gõ tên model hoặc SKU để tìm nhanh..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-16 text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {(selectedModel || modelSearch) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedModel('');
                    setModelSearch('');
                    setIsModelDropdownOpen(true);
                  }}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  title="Xóa lựa chọn"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsModelDropdownOpen((prev) => !prev)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                title="Mở danh sách"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          {selectedModelObj && selectedWarehouseObj && (
            <p className="mt-1.5 text-xs text-slate-500">
              Tồn kho hiện tại tại <span className="font-medium text-slate-700">{selectedWarehouseObj.name}</span>:{' '}
              <span className="font-semibold text-indigo-600">
                {getModelStockInSelectedWarehouse(selectedModelObj.name)} cái
              </span>
            </p>
          )}

          {isModelDropdownOpen && (
            <div className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
              {filteredModels.length === 0 ? (
                <div className="px-4 py-3 text-sm text-slate-500 text-center">
                  Không tìm thấy model phù hợp với &ldquo;{modelSearch}&rdquo;
                </div>
              ) : (
                filteredModels.map((model) => {
                  const isSelected = model.id === selectedModel;
                  const stockInWh = getModelStockInSelectedWarehouse(model.name);
                  return (
                    <button
                      type="button"
                      key={model.id}
                      onClick={() => {
                        setSelectedModel(model.id);
                        setModelSearch('');
                        setIsModelDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors ${isSelected
                          ? 'bg-indigo-50 text-indigo-700 font-medium'
                          : 'text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                      <div>
                        <span className="font-medium text-slate-900">{model.name}</span>{' '}
                        <span className="text-xs text-slate-500">({model.sku})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {stockInWh !== null && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                            Tồn: {stockInWh}
                          </span>
                        )}
                        {isSelected && <Check className="h-4 w-4 text-indigo-600" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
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