'use client';

import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useStock } from '@/contexts/StockContext';

// Màu cho từng model (tự động gán theo thứ tự)
const MODEL_COLORS = [
  '#6366f1', '#22c55e', '#f97316', '#0ea5e9',
  '#ec4899', '#a855f7', '#14b8a6', '#eab308',
];

export function StockGrid() {
  const { stockData, models } = useStock();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Chỉ lấy những model có tồn kho > 0 (ít nhất tại 1 kho) để hiển thị trên chart
  const activeModelNames = models
    .filter(m => 
      Object.values(stockData).some(items => 
        items.some(item => item.model === m.name && item.quantity > 0)
      )
    )
    .map(m => m.name);

  // Build chartData động theo tên model thực tế từ DB
  const chartData = Object.entries(stockData).map(([warehouse, items]) => {
    const entry: Record<string, string | number> = { warehouse };
    activeModelNames.forEach(modelName => {
      entry[modelName] = items?.find(item => item.model === modelName)?.quantity ?? 0;
    });
    return entry;
  });

  const hasData = mounted && chartData.length > 0 && activeModelNames.length > 0;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Tồn kho theo model</h2>
          <p className="mt-1 text-sm text-slate-600">Tổng hợp tồn của 4 kho, cập nhật realtime.</p>
        </div>
      </div>

      <div className="h-[360px]">
        {!hasData ? (
          <div className="flex h-full items-center justify-center rounded-3xl border border-slate-200 bg-slate-50 text-slate-500">
            Chưa có dữ liệu để hiển thị
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 16, right: 24, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="warehouse" tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <Tooltip />
              <Legend />
              {activeModelNames.map((modelName, idx) => (
                <Bar
                  key={modelName}
                  dataKey={modelName}
                  stackId="a"
                  fill={MODEL_COLORS[idx % MODEL_COLORS.length]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </section>
  );
}
