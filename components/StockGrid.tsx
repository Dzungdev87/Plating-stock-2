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
  TooltipProps,
} from 'recharts';
import { useStock } from '@/contexts/StockContext';

// Bảng màu đậm, rõ nét cho từng model (không dùng màu trắng/sáng nhạt)
const MODEL_COLORS = [
  '#6366f1', // Indigo
  '#10b981', // Emerald
  '#f97316', // Orange
  '#0ea5e9', // Sky
  '#ec4899', // Pink
  '#8b5cf6', // Violet
  '#14b8a6', // Teal
  '#eab308', // Yellow-Gold
  '#ef4444', // Red
  '#3b82f6', // Blue
  '#84cc16', // Lime
  '#d946ef', // Fuchsia
  '#f59e0b', // Amber
  '#06b6d4', // Cyan
  '#6366f1', // Indigo
  '#16a34a', // Green
];

function CustomStockTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  // Chỉ giữ lại những model có số lượng tồn > 0 tại kho đang trỏ chuột
  const nonZeroItems = payload.filter((item) => Number(item.value) > 0);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <p className="mb-2 font-semibold text-slate-900 border-b border-slate-100 pb-1.5">{label}</p>
      {nonZeroItems.length === 0 ? (
        <p className="text-xs text-slate-400 italic">Không có model nào tồn kho</p>
      ) : (
        <div className="space-y-1.5">
          {nonZeroItems.map((item) => (
            <div key={item.dataKey} className="flex items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-slate-700">{item.name}</span>
              </div>
              <span className="font-semibold text-slate-900">{item.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StockGrid() {
  const { stockData, models } = useStock();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Chỉ lấy danh sách tên model duy nhất (unique) có tồn kho > 0 (ít nhất tại 1 kho)
  // Tránh trường hợp trùng tên model trong DB tạo ra 2 <Bar> cùng dataKey/key gây đứt/trắng cột
  const activeModelNames = Array.from(
    new Set(
      models
        .filter(m =>
          Object.values(stockData).some(items =>
            items.some(item => item.model === m.name && item.quantity > 0)
          )
        )
        .map(m => m.name)
    )
  );

  // Build chartData động theo tên model thực tế từ DB (cộng dồn nếu trùng tên model trong cùng kho)
  const chartData = Object.entries(stockData).map(([warehouse, items]) => {
    const entry: Record<string, string | number> = { warehouse };
    activeModelNames.forEach(modelName => {
      const totalQty = (items || [])
        .filter(item => item.model === modelName)
        .reduce((sum, item) => sum + item.quantity, 0);
      entry[modelName] = totalQty;
    });
    return entry;
  });

  const hasData = mounted && chartData.length > 0 && activeModelNames.length > 0;

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Tồn kho theo model</h2>
          <p className="mt-1 text-sm text-slate-600">Tổng hợp tồn kho, cập nhật realtime.</p>
        </div>
      </div>

      <div className="h-[400px]">
        {!hasData ? (
          <div className="flex h-full items-center justify-center rounded-3xl border border-slate-200 bg-slate-50 text-slate-500">
            Chưa có dữ liệu để hiển thị
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 16, right: 24, left: 0, bottom: 24 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="warehouse"
                tickLine={false}
                axisLine={false}
                interval={0}
                angle={-35}
                textAnchor="end"
                height={70}
                dy={6}
                tick={{ fontSize: 12, fill: '#475569' }}
              />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#475569' }} />
              <Tooltip content={<CustomStockTooltip />} />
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
