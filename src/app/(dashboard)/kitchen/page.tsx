'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChefHat,
  Clock,
  CheckCircle,
  ArrowRight,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { formatCurrency, getElapsedMinutes } from '@/lib/utils';
import type { Order, OrderStatus } from '@/types';

const statusConfig: Record<string, { label: string; color: string; bgColor: string; borderColor: string }> = {
  PENDING: { label: 'Menunggu', color: 'text-yellow-600', bgColor: 'bg-yellow-100 dark:bg-yellow-900/50', borderColor: 'border-yellow-200 dark:border-yellow-800' },
  PROCESSING: { label: 'Masak', color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-900/50', borderColor: 'border-blue-200 dark:border-blue-800' },
  READY: { label: 'Siap', color: 'text-green-600', bgColor: 'bg-green-100 dark:bg-green-900/50', borderColor: 'border-green-200 dark:border-green-800' },
  SERVED: { label: 'Disajikan', color: 'text-purple-600', bgColor: 'bg-purple-100 dark:bg-purple-900/50', borderColor: 'border-purple-200 dark:border-purple-800' },
  COMPLETED: { label: 'Selesai', color: 'text-gray-600', bgColor: 'bg-gray-100 dark:bg-gray-900/50', borderColor: 'border-gray-200 dark:border-gray-800' },
  CANCELLED: { label: 'Dibatalkan', color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-900/50', borderColor: 'border-red-200 dark:border-red-800' },
};

interface OrderCardProps {
  order: Order;
  tables: { id: string; number: number; name?: string }[];
  onStatusChange: (orderId: string, status: OrderStatus) => void;
}

function OrderCard({ order, tables, onStatusChange }: OrderCardProps) {
  const table = tables.find((t) => t.id === order.tableId);
  const [elapsed, setElapsed] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setElapsed(getElapsedMinutes(order.createdAt));
    const interval = setInterval(() => {
      setElapsed(getElapsedMinutes(order.createdAt));
    }, 10000);
    return () => clearInterval(interval);
  }, [order.createdAt]);

  const getNextAction = (status: string) => {
    switch (status) {
      case 'PENDING':
        return { label: 'Terima', icon: <ChefHat className="w-4 h-4" />, color: 'bg-blue-500 hover:bg-blue-600 active:bg-blue-700' };
      case 'PROCESSING':
        return { label: 'Siap', icon: <CheckCircle className="w-4 h-4" />, color: 'bg-green-500 hover:bg-green-600 active:bg-green-700' };
      case 'READY':
        return { label: 'Sajikan', icon: <ArrowRight className="w-4 h-4" />, color: 'bg-purple-500 hover:bg-purple-600 active:bg-purple-700' };
      default:
        return null;
    }
  };

  const action = getNextAction(order.status);
  const config = statusConfig[order.status] || statusConfig.PENDING;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={`p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-card border shadow-sm ${config.borderColor}`}
    >
      <div className="flex items-start justify-between mb-2 sm:mb-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-lg sm:text-xl md:text-2xl font-bold">
              {table ? `#${table.number}` : 'Takeaway'}
            </span>
            {table && (
              <span className="text-[10px] sm:text-xs text-muted-foreground hidden sm:inline truncate">{table.name}</span>
            )}
          </div>
          <p className="text-[10px] sm:text-xs text-muted-foreground">{order.orderNumber}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0 ml-2">
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
          <span
            className={`text-[10px] sm:text-xs md:text-sm font-bold ${
              elapsed > 15 ? 'text-red-600' : elapsed > 10 ? 'text-yellow-600' : 'text-muted-foreground'
            }`}
          >
            {mounted ? `${elapsed}m` : ''}
          </span>
        </div>
      </div>

      <div className="space-y-1.5 sm:space-y-2 mb-2 sm:mb-3">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-start gap-1.5 sm:gap-2">
            <span className="flex items-center justify-center w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 rounded-md bg-secondary text-[10px] sm:text-xs font-bold shrink-0">
              {item.quantity}
            </span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-xs sm:text-sm truncate">
                {item.product?.name || 'Product'}
              </p>
              {item.notes && (
                <p className="text-[10px] sm:text-xs text-muted-foreground italic truncate">
                  {item.notes}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {order.notes && (
        <div className="p-1.5 sm:p-2 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 mb-2 sm:mb-3">
          <p className="text-[10px] sm:text-xs text-yellow-700 dark:text-yellow-300">
            {order.notes}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between pt-2 sm:pt-3 border-t border-border">
        <p className="font-bold text-xs sm:text-sm">{formatCurrency(order.totalAmount)}</p>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {order.status === 'PENDING' && (
            <button
              onClick={() => onStatusChange(order.id, 'CANCELLED')}
              className="flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg font-semibold text-[10px] sm:text-xs text-white transition-colors bg-red-500 hover:bg-red-600 active:bg-red-700 min-h-[36px]"
            >
              <XCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span className="hidden xs:inline">Batal</span>
            </button>
          )}
          {action && (
            <button
              onClick={() => onStatusChange(order.id, order.status)}
              className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg font-semibold text-[10px] sm:text-xs text-white transition-colors ${action.color} min-h-[36px]`}
            >
              {action.icon}
              {action.label}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

interface OrderColumnProps {
  title: string;
  orders: Order[];
  tables: { id: string; number: number; name?: string }[];
  onStatusChange: (orderId: string, status: OrderStatus) => void;
  status: string;
}

function OrderColumn({ title, orders: columnOrders, tables, onStatusChange, status }: OrderColumnProps) {
  const config = statusConfig[status] ?? statusConfig.PENDING;
  return (
    <div className="space-y-2 sm:space-y-3">
      <div className={`flex items-center gap-2 px-3 py-2 sm:py-2.5 rounded-lg sm:rounded-xl ${config.bgColor} sticky top-0 z-10`}>
        <span className={`font-bold text-xs sm:text-sm ${config.color}`}>{title}</span>
        <span className={`ml-auto text-xs sm:text-sm font-black ${config.color}`}>
          {columnOrders.length}
        </span>
      </div>
      <div className="space-y-2 sm:space-y-3">
        <AnimatePresence mode="popLayout">
          {columnOrders.map((order) => (
            <OrderCard key={order.id} order={order} tables={tables} onStatusChange={onStatusChange} />
          ))}
        </AnimatePresence>
        {columnOrders.length === 0 && (
          <div className="p-4 sm:p-6 text-center text-muted-foreground rounded-lg sm:rounded-xl border border-dashed border-border text-xs sm:text-sm">
            Belum ada pesanan
          </div>
        )}
      </div>
    </div>
  );
}

export default function KitchenPage() {
  const orders = useAppStore((s) => s.orders);
  const tables = useAppStore((s) => s.tables);
  const payments = useAppStore((s) => s.payments);
  const updateOrderStatus = useAppStore((s) => s.updateOrderStatus);
  const updateTableStatus = useAppStore((s) => s.updateTableStatus);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const prevProcessingCount = useRef(0);
  const isFirstRender = useRef(true);

  const pendingOrders = useMemo(
    () => orders
      .filter((o) => o.status === 'PENDING')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [orders]
  );
  const processingOrders = useMemo(
    () => orders
      .filter((o) => o.status === 'PROCESSING')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [orders]
  );
  const readyOrders = useMemo(
    () => orders
      .filter((o) => o.status === 'READY')
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [orders]
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      prevProcessingCount.current = pendingOrders.length;
      return;
    }
    if (pendingOrders.length > prevProcessingCount.current) {
      try {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 800;
        osc.type = 'sine';
        gain.gain.value = 0.3;
        osc.start();
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        osc.stop(ctx.currentTime + 0.5);
      } catch (error) {
        console.warn('Audio chime failed:', error);
      }
    }
    prevProcessingCount.current = pendingOrders.length;
  }, [pendingOrders.length]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
      }
    };
  }, []);

  const handleStatusChange = (orderId: string, status: OrderStatus) => {
    if (status === 'CANCELLED') {
      updateOrderStatus(orderId, 'CANCELLED');
    } else if (status === 'PENDING') {
      updateOrderStatus(orderId, 'PROCESSING');
    } else if (status === 'PROCESSING') {
      updateOrderStatus(orderId, 'READY');
    } else if (status === 'READY') {
      const isPrepaid = payments.some((p) => p.orderId === orderId && p.status === 'COMPLETED');
      if (isPrepaid) {
        const order = orders.find((o) => o.id === orderId);
        updateOrderStatus(orderId, 'COMPLETED');
        if (order?.tableId) {
          const hasOtherActive = orders.some(
            (o) => o.id !== orderId && o.tableId === order.tableId && !['COMPLETED', 'CANCELLED'].includes(o.status)
          );
          if (!hasOtherActive) {
            updateTableStatus(order.tableId, 'AVAILABLE');
          }
        }
      } else {
        updateOrderStatus(orderId, 'SERVED');
      }
    }
  };

  const totalOrders = pendingOrders.length + processingOrders.length + readyOrders.length;

  return (
    <div className="space-y-3 sm:space-y-4 md:space-y-6">
      <div className="space-y-3">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Kitchen Display</h1>
          <p className="text-xs sm:text-sm md:text-base text-muted-foreground">
            {totalOrders > 0 ? `${totalOrders} pesanan aktif` : 'Tidak ada pesanan aktif'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-yellow-100 dark:bg-yellow-900/50 rounded-lg">
            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-yellow-600" />
            <span className="font-bold text-yellow-600 text-[10px] sm:text-xs">{pendingOrders.length}</span>
            <span className="font-medium text-yellow-600 text-[10px] sm:text-xs hidden sm:inline">Baru</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-blue-100 dark:bg-blue-900/50 rounded-lg">
            <ChefHat className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600" />
            <span className="font-bold text-blue-600 text-[10px] sm:text-xs">{processingOrders.length}</span>
            <span className="font-medium text-blue-600 text-[10px] sm:text-xs hidden sm:inline">Masak</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-green-100 dark:bg-green-900/50 rounded-lg">
            <CheckCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600" />
            <span className="font-bold text-green-600 text-[10px] sm:text-xs">{readyOrders.length}</span>
            <span className="font-medium text-green-600 text-[10px] sm:text-xs hidden sm:inline">Siap</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
        <OrderColumn title="Pesanan Baru" orders={pendingOrders} tables={tables} onStatusChange={handleStatusChange} status="PENDING" />
        <OrderColumn title="Masak" orders={processingOrders} tables={tables} onStatusChange={handleStatusChange} status="PROCESSING" />
        <OrderColumn title="Siap" orders={readyOrders} tables={tables} onStatusChange={handleStatusChange} status="READY" />
      </div>
    </div>
  );
}
