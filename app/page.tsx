import type { Metadata } from 'next';
import { DashboardShell } from '@/components/DashboardShell';

export const metadata: Metadata = {
  title: 'Dashboard tồn kho',
  description: 'Bảng điều khiển tồn kho bộ phận Finishing theo model và lịch sử xuất nhập'
};

export default function HomePage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <DashboardShell />
    </main>
  );
}
