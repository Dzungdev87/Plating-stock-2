import type { Metadata } from 'next';
import './globals.css';
import { Navigation } from '@/components/Navigation';
import { StockProvider } from '@/contexts/StockContext';
import { ToastProvider } from '@/components/ToastProvider';

export const metadata: Metadata = {
  title: 'Finishing Stock',
  description: 'Inventory management dashboard for 4 warehouses'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50">
        <ToastProvider>
          <StockProvider>
            <Navigation />
            <div className="pt-16 sm:pt-20">
              {children}
            </div>
          </StockProvider>
        </ToastProvider>
      </body>
    </html>
  );
}