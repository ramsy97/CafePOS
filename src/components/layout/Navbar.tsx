'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sun,
  Moon,
  Bell,
  Coffee,
  ChevronDown,
  Menu,
  AlertTriangle,
  ShoppingCart,
  Clock,
  X,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { RoleSwitcher } from '@/components/ui/RoleSwitcher';
import type { Role } from '@/types';

interface Notification {
  id: string;
  type: 'low_stock' | 'new_order' | 'order_ready' | 'booking';
  title: string;
  message: string;
  time: string;
  read: boolean;
}

interface NavbarProps {
  onMenuToggle?: () => void;
}

export function Navbar({ onMenuToggle }: NavbarProps) {
  const { currentUser, activeRole, ingredients, orders, bookings, getLowStockIngredients } = useAppStore();
  const [showRoleSwitcher, setShowRoleSwitcher] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const notifRef = useRef<HTMLDivElement>(null);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.classList.toggle('dark');
  };

  const notifications: Notification[] = [];

  getLowStockIngredients().forEach((ing) => {
    notifications.push({
      id: `low-${ing.id}`,
      type: 'low_stock',
      title: 'Low Stock',
      message: `${ing.name} is running low (${ing.stock} ${ing.unit})`,
      time: 'Now',
      read: false,
    });
  });

  const pendingOrders = orders.filter((o) => o.status === 'PENDING');
  if (pendingOrders.length > 0) {
    notifications.push({
      id: 'pending-orders',
      type: 'new_order',
      title: 'New Orders',
      message: `${pendingOrders.length} order waiting to be processed`,
      time: 'Now',
      read: false,
    });
  }

  const readyOrders = orders.filter((o) => o.status === 'READY');
  if (readyOrders.length > 0) {
    notifications.push({
      id: 'ready-orders',
      type: 'order_ready',
      title: 'Orders Ready',
      message: `${readyOrders.length} order ready to serve`,
      time: 'Now',
      read: false,
    });
  }

  const pendingBookings = bookings.filter((b) => b.status === 'CONFIRMED');
  if (pendingBookings.length > 0) {
    notifications.push({
      id: 'pending-bookings',
      type: 'booking',
      title: 'Reservations',
      message: `${pendingBookings.length} upcoming reservation`,
      time: 'Now',
      read: false,
    });
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getNotifIcon = (type: Notification['type']) => {
    switch (type) {
      case 'low_stock': return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      case 'new_order': return <ShoppingCart className="w-4 h-4 text-blue-500" />;
      case 'order_ready': return <Clock className="w-4 h-4 text-green-500" />;
      case 'booking': return <Coffee className="w-4 h-4 text-purple-500" />;
    }
  };

  const roleColors: Record<Role, string> = {
    OWNER: 'bg-purple-500',
    CASHIER: 'bg-green-500',
    WAITER: 'bg-blue-500',
    KITCHEN: 'bg-orange-500',
    INVENTORY: 'bg-cyan-500',
    CUSTOMER: 'bg-pink-500',
  };

  return (
    <>
      <nav className="sticky top-0 z-50 glass border-b border-border">
        <div className="flex items-center justify-between h-12 sm:h-14 md:h-16 px-2.5 sm:px-3 md:px-4 lg:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={onMenuToggle}
              className="p-2 rounded-lg hover:bg-secondary transition-colors lg:hidden min-w-[36px] min-h-[36px] flex items-center justify-center"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-lg sm:rounded-xl bg-primary text-primary-foreground">
              <Coffee className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="hidden sm:block">
              <h1 className="text-base sm:text-lg font-bold">CafePOS</h1>
              <p className="text-[10px] sm:text-xs text-muted-foreground">Management System</p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 md:gap-4">
            <button
              onClick={() => setShowRoleSwitcher(true)}
              className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 rounded-lg bg-secondary hover:bg-secondary/80 active:bg-secondary/60 transition-colors min-h-[36px]"
            >
              <span className={`w-2 h-2 rounded-full ${roleColors[activeRole]}`} />
              <span className="text-xs sm:text-sm font-medium hidden sm:inline">{activeRole}</span>
              <ChevronDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
            </button>

            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-1.5 sm:p-2 rounded-lg hover:bg-secondary active:bg-secondary/80 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
              >
                <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-red-500 text-white text-[8px] sm:text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-72 sm:w-80 bg-card rounded-xl shadow-2xl border border-border overflow-hidden z-50"
                  >
                    <div className="flex items-center justify-between p-3 border-b border-border">
                      <h3 className="font-semibold text-sm">Notifications</h3>
                      {unreadCount > 0 && (
                        <span className="text-xs text-muted-foreground">{unreadCount} new</span>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-muted-foreground text-sm">
                          No notifications
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            className="flex items-start gap-3 p-3 hover:bg-secondary/50 transition-colors border-b border-border last:border-0"
                          >
                            <div className="mt-0.5">{getNotifIcon(notif.type)}</div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium">{notif.title}</p>
                              <p className="text-xs text-muted-foreground truncate">{notif.message}</p>
                              <p className="text-xs text-muted-foreground mt-1">{notif.time}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              onClick={toggleTheme}
              className="p-1.5 sm:p-2 rounded-lg hover:bg-secondary active:bg-secondary/80 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4 sm:w-5 sm:h-5" />
              ) : (
                <Sun className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </button>

            <div className="hidden md:flex items-center gap-3 pl-3 md:pl-4 border-l border-border">
              <div className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center text-primary-foreground font-semibold text-xs sm:text-sm">
                {currentUser.name.charAt(0)}
              </div>
              <div>
                <p className="text-xs sm:text-sm font-medium">{currentUser.name}</p>
                <p className="text-[10px] sm:text-xs text-muted-foreground">{currentUser.email}</p>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <AnimatePresence>
        {showRoleSwitcher && (
          <RoleSwitcher onClose={() => setShowRoleSwitcher(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
