'use client';

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { useAppStore } from '@/lib/store';

function useStorageSync() {
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'cafepos-storage' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed.state) {
            useAppStore.setState(parsed.state, true);
          }
        } catch {
          // ignore parse errors
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useStorageSync();

  return (
    <div className="min-h-[100dvh] bg-background">
      <Navbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
      <div className="flex">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="flex-1 min-w-0 p-2.5 sm:p-3 md:p-4 lg:p-6 bg-background min-h-[calc(100dvh-3.5rem)] sm:min-h-[calc(100dvh-4rem)]">
          {children}
        </main>
      </div>
    </div>
  );
}
