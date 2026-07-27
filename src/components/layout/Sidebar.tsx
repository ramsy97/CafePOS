'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  ShoppingCart,
  Users,
  ChefHat,
  Package,
  ShoppingBag,
  Home,
  X,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import type { Role } from '@/types';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: Role[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', href: '/owner', icon: <LayoutDashboard className="w-5 h-5" />, roles: ['OWNER'] },
  { label: 'POS Terminal', href: '/cashier', icon: <ShoppingCart className="w-5 h-5" />, roles: ['CASHIER'] },
  { label: 'Tables & Orders', href: '/waiter', icon: <Users className="w-5 h-5" />, roles: ['WAITER'] },
  { label: 'Kitchen Display', href: '/kitchen', icon: <ChefHat className="w-5 h-5" />, roles: ['KITCHEN'] },
  { label: 'Inventory', href: '/inventory', icon: <Package className="w-5 h-5" />, roles: ['INVENTORY'] },
  { label: 'QR Menu', href: '/customer', icon: <ShoppingBag className="w-5 h-5" />, roles: ['CUSTOMER'] },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { activeRole } = useAppStore();

  const filteredItems = navItems.filter((item) => item.roles.includes(activeRole));

  const sidebarContent = (
    <>
      <div className="p-4">
        <nav className="space-y-1">
          {filteredItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  'sidebar-link',
                  isActive && 'active'
                )}
              >
                {item.icon}
                <span>{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="activeNav"
                    className="absolute left-0 w-1 h-6 rounded-r-full bg-primary"
                  />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="absolute bottom-0 w-full p-4 border-t border-border">
        <Link
          href="/"
          onClick={onClose}
          className="sidebar-link text-muted-foreground hover:text-foreground"
        >
          <Home className="w-5 h-5" />
          <span>Back to Home</span>
        </Link>
      </div>
    </>
  );

  return (
    <>
      <aside className="hidden lg:block w-56 xl:w-64 min-h-[calc(100dvh-3.5rem)] sm:min-h-[calc(100dvh-4rem)] border-r border-border bg-card relative">
        {sidebarContent}
      </aside>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={onClose}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed left-0 top-12 sm:top-14 md:top-16 bottom-0 w-64 bg-card border-r border-border z-50 lg:hidden"
            >
              <div className="flex justify-end p-2">
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-secondary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
