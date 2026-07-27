'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Plus,
  Trash2,
  Clock,
  CheckCircle,
  Utensils,
  X,
  Minus,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { formatCurrency, getElapsedMinutes } from '@/lib/utils';
import type { TableStatus, Product } from '@/types';

const statusConfig: Record<TableStatus, { label: string; color: string; bgColor: string; icon: React.ReactNode }> = {
  AVAILABLE: { label: 'Tersedia', color: 'text-green-600', bgColor: 'bg-green-100 dark:bg-green-900/50', icon: <CheckCircle className="w-4 h-4 md:w-5 md:h-5" /> },
  OCCUPIED: { label: 'Terisi', color: 'text-red-600', bgColor: 'bg-red-100 dark:bg-red-900/50', icon: <Users className="w-4 h-4 md:w-5 md:h-5" /> },
  WAITING_PAYMENT: { label: 'Bayar', color: 'text-yellow-600', bgColor: 'bg-yellow-100 dark:bg-yellow-900/50', icon: <Clock className="w-4 h-4 md:w-5 md:h-5" /> },
  RESERVED: { label: 'Reservasi', color: 'text-blue-600', bgColor: 'bg-blue-100 dark:bg-blue-900/50', icon: <Clock className="w-4 h-4 md:w-5 md:h-5" /> },
  CLEANING: { label: 'Bersih', color: 'text-purple-600', bgColor: 'bg-purple-100 dark:bg-purple-900/50', icon: <Utensils className="w-4 h-4 md:w-5 md:h-5" /> },
};

const orderStatusColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300',
  PROCESSING: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
  READY: 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300',
  SERVED: 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300',
  COMPLETED: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  CANCELLED: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
};

export default function WaiterPage() {
  const { tables, orders, products, categories, addToCart, setSelectedTable, createOrder, updateTableStatus, updateOrderStatus, selectedTableId } = useAppStore();
  const selectedTable = tables.find((t) => t.id === selectedTableId) ?? null;
  const [showOrderDialog, setShowOrderDialog] = useState(false);
  const [orderItems, setOrderItems] = useState<{ product: Product; quantity: number; notes: string }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [imgErrors, setImgErrors] = useState<Set<string>>(new Set());

  const todayString = new Date().toDateString();

  const tableOrders = selectedTable
    ? orders.filter((o) => o.tableId === selectedTable.id && !['COMPLETED', 'CANCELLED'].includes(o.status))
    : [];

  const completedTableOrders = selectedTable
    ? orders.filter(
        (o) =>
          o.tableId === selectedTable.id &&
          o.status === 'COMPLETED' &&
          new Date(o.createdAt).toDateString() === todayString
      )
    : [];

  const filteredProducts = products.filter((p) => {
    const matchesCategory = !selectedCategory || p.categoryId === selectedCategory;
    return matchesCategory && p.isAvailable;
  });

  const handleAddItem = (product: Product) => {
    const existing = orderItems.find((i) => i.product.id === product.id);
    if (existing) {
      setOrderItems(
        orderItems.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        )
      );
    } else {
      setOrderItems([...orderItems, { product, quantity: 1, notes: '' }]);
    }
  };

  const handleDecreaseItem = (productId: string) => {
    const existing = orderItems.find((i) => i.product.id === productId);
    if (existing && existing.quantity > 1) {
      setOrderItems(
        orderItems.map((i) =>
          i.product.id === productId ? { ...i, quantity: i.quantity - 1 } : i
        )
      );
    } else {
      setOrderItems(orderItems.filter((i) => i.product.id !== productId));
    }
  };

  const handleUpdateNotes = (productId: string, notes: string) => {
    setOrderItems(
      orderItems.map((i) => (i.product.id === productId ? { ...i, notes } : i))
    );
  };

  const handleRemoveItem = (productId: string) => {
    setOrderItems(orderItems.filter((i) => i.product.id !== productId));
  };

  const handleSubmitOrder = () => {
    if (!selectedTable || orderItems.length === 0) return;

    orderItems.forEach((item) => {
      for (let i = 0; i < item.quantity; i++) {
        addToCart(item.product, item.notes);
      }
    });

    setSelectedTable(selectedTable.id);
    createOrder();
    setShowOrderDialog(false);
    setOrderItems([]);
    setSelectedCategory(null);
  };

  const handleCloseDialog = () => {
    setShowOrderDialog(false);
    setOrderItems([]);
    setSelectedCategory(null);
  };

  return (
    <div className="space-y-3 sm:space-y-4 md:space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">Meja</h1>
          <p className="text-xs sm:text-sm md:text-base text-muted-foreground">Kelola meja dan pesanan</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3 md:gap-4">
        {tables.map((table) => {
          const config = statusConfig[table.status];
          const activeOrder = orders.find(
            (o) => o.tableId === table.id && !['COMPLETED', 'CANCELLED'].includes(o.status)
          );
          return (
            <motion.button
              key={table.id}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setSelectedTable(table.id)}
              className={`p-3 sm:p-4 md:p-6 rounded-xl sm:rounded-2xl border-2 text-left transition-all ${
                selectedTable?.id === table.id
                  ? 'border-primary ring-2 ring-primary/20 shadow-md'
                  : 'border-border hover:border-primary/50 active:border-primary/70'
              }`}
            >
              <div className="flex items-center justify-between mb-2 sm:mb-3 md:mb-4">
                <span className="text-lg sm:text-2xl md:text-3xl font-black">#{table.number}</span>
                <div className={`p-1 sm:p-1.5 md:p-2 rounded-lg sm:rounded-xl ${config.bgColor} ${config.color}`}>
                  {config.icon}
                </div>
              </div>
              <p className="text-[10px] sm:text-xs text-muted-foreground mb-1.5 sm:mb-2 truncate">{table.name}</p>
              <div className="flex items-center justify-between">
                <span className={`text-[9px] sm:text-[10px] md:text-xs px-1.5 sm:px-2 py-0.5 rounded-full font-bold ${config.bgColor} ${config.color}`}>
                  {config.label}
                </span>
                <span className="text-[10px] sm:text-xs text-muted-foreground">{table.seats}</span>
              </div>
              {activeOrder && (
                <div className="mt-1.5 sm:mt-2 pt-1.5 sm:pt-2 border-t border-border">
                  <p className="text-[9px] sm:text-[10px] md:text-xs text-muted-foreground truncate">
                    {activeOrder.orderNumber} • {activeOrder.items.length} item
                  </p>
                </div>
              )}
            </motion.button>
          );
        })}
      </div>

      {selectedTable && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3 sm:p-4 md:p-6 rounded-xl sm:rounded-2xl bg-card border border-border"
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-3 mb-3 sm:mb-4">
            <div>
              <h2 className="text-base sm:text-lg md:text-xl font-bold">
                #{selectedTable.number} - {selectedTable.name}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {statusConfig[selectedTable.status].label} • {selectedTable.seats} kursi
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {selectedTable.status === 'AVAILABLE' && (
                <button
                  onClick={() => setShowOrderDialog(true)}
                  className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 active:bg-primary/80 text-xs sm:text-sm font-medium min-h-[40px]"
                >
                  <Plus className="w-4 h-4" />
                  Pesan
                </button>
              )}
              {selectedTable.status === 'OCCUPIED' && (
                <>
                  <button
                    onClick={() => setShowOrderDialog(true)}
                    className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 active:bg-blue-700 text-xs sm:text-sm font-medium min-h-[40px]"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah
                  </button>
                  <button
                    onClick={() => updateTableStatus(selectedTable.id, 'WAITING_PAYMENT')}
                    className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 active:bg-yellow-700 text-xs sm:text-sm font-medium min-h-[40px]"
                  >
                    Bayar
                  </button>
                </>
              )}
              {selectedTable.status === 'WAITING_PAYMENT' && (
                <button
                  onClick={() => updateTableStatus(selectedTable.id, 'CLEANING')}
                  className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 active:bg-purple-700 text-xs sm:text-sm font-medium min-h-[40px]"
                >
                  Bersihkan
                </button>
              )}
              {selectedTable.status === 'CLEANING' && (
                <button
                  onClick={() => updateTableStatus(selectedTable.id, 'AVAILABLE')}
                  className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 active:bg-green-700 text-xs sm:text-sm font-medium min-h-[40px]"
                >
                  Selesai
                </button>
              )}
              {selectedTable.status === 'RESERVED' && (
                <button
                  onClick={() => updateTableStatus(selectedTable.id, 'AVAILABLE')}
                  className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 active:bg-gray-700 text-xs sm:text-sm font-medium min-h-[40px]"
                >
                  Batal
                </button>
              )}
            </div>
          </div>

          {tableOrders.length > 0 && (
            <div className="mt-3 sm:mt-4">
              <h3 className="font-bold text-sm sm:text-base mb-2 sm:mb-3">Pesanan Aktif</h3>
              <div className="space-y-2 sm:space-y-3">
                {tableOrders.map((order) => {
                  const elapsed = getElapsedMinutes(order.createdAt);
                  return (
                    <div
                      key={order.id}
                      className="p-2.5 sm:p-3 md:p-4 rounded-lg sm:rounded-xl bg-secondary/50"
                    >
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-xs sm:text-sm">{order.orderNumber}</p>
                            <span className="text-[10px] sm:text-xs text-muted-foreground">{elapsed}m lalu</span>
                          </div>
                          <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                            {order.items.length} item • {formatCurrency(order.totalAmount)}
                          </p>
                          <div className="mt-1 text-[9px] sm:text-[10px] text-muted-foreground">
                            {order.items.map((item, index) => (
                              <span key={item.id}>
                                {item.quantity}x {item.product?.name || 'Product'}{index < order.items.length - 1 ? ', ' : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                          <span className={`text-[9px] sm:text-[10px] md:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full font-bold ${orderStatusColors[order.status] || 'bg-gray-100 text-gray-700'}`}>
                            {order.status}
                          </span>
                          {order.status === 'SERVED' && (
                            <span className="text-[9px] sm:text-[10px] text-muted-foreground">Menunggu bayar</span>
                          )}
                          {(order.status === 'PENDING' || order.status === 'PROCESSING') && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'CANCELLED')}
                              className="text-[9px] sm:text-[10px] md:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full font-bold bg-red-100 text-red-700 hover:bg-red-200 active:bg-red-300 dark:bg-red-900/50 dark:text-red-300 min-h-[28px]"
                            >
                              Batal
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {completedTableOrders.length > 0 && (
            <div className="mt-3 sm:mt-4">
              <h3 className="font-bold text-xs sm:text-sm text-muted-foreground mb-2">Selesai Hari Ini</h3>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {completedTableOrders.map((order) => (
                  <span key={order.id} className="text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300 rounded-full font-medium">
                    {order.orderNumber} - {formatCurrency(order.totalAmount)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      <AnimatePresence>
        {showOrderDialog && selectedTable && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
            onClick={handleCloseDialog}
          >
            <motion.div
              initial={{ y: '100%', scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: '100%', scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-4xl max-h-[90vh] bg-card sm:rounded-2xl rounded-t-2xl shadow-2xl border border-border overflow-hidden flex flex-col"
            >
              <div className="p-3 sm:p-4 border-b border-border flex items-center justify-between">
                <h2 className="text-base sm:text-lg md:text-xl font-bold">
                  {selectedTable.status === 'AVAILABLE' ? 'Pesanan Baru' : 'Tambah'} - #{selectedTable.number}
                </h2>
                <button
                  onClick={handleCloseDialog}
                  className="p-2 rounded-lg hover:bg-secondary min-w-[36px] min-h-[36px] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 sm:p-4">
                <div className="flex gap-1.5 sm:gap-2 mb-3 sm:mb-4 overflow-x-auto pb-1 scrollbar-hide">
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-xs font-medium whitespace-nowrap transition-colors min-h-[32px] ${
                      !selectedCategory ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-secondary hover:bg-secondary/80 active:bg-secondary/60'
                    }`}
                  >
                    Semua
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-xs font-medium whitespace-nowrap transition-colors min-h-[32px] ${
                        selectedCategory === cat.id ? 'bg-primary text-primary-foreground shadow-sm' : 'bg-secondary hover:bg-secondary/80 active:bg-secondary/60'
                      }`}
                    >
                      {cat.icon} {cat.name}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-2.5 md:gap-3">
                  {filteredProducts.map((product) => (
                    <button
                      key={product.id}
                      onClick={() => handleAddItem(product)}
                      className="p-2 sm:p-2.5 md:p-3 rounded-lg sm:rounded-xl border border-border hover:border-primary/50 active:border-primary/70 active:bg-secondary/50 text-left transition-all"
                    >
                      <div className="w-full aspect-square rounded-lg sm:rounded-xl bg-secondary mb-1 sm:mb-1.5 md:mb-2 overflow-hidden">
                        {product.image && !imgErrors.has(product.id) ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover"
                            loading="lazy"
                            onError={() => setImgErrors((prev) => new Set(prev).add(product.id))}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-lg sm:text-xl md:text-2xl">
                            {categories.find((c) => c.id === product.categoryId)?.icon || '🍽️'}
                          </div>
                        )}
                      </div>
                      <p className="font-medium text-[10px] sm:text-xs md:text-sm truncate">{product.name}</p>
                      <p className="text-[10px] sm:text-xs text-primary font-bold mt-0.5">
                        {formatCurrency(product.price)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {orderItems.length > 0 && (
                <div className="p-3 sm:p-4 border-t border-border bg-secondary/30">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-xs sm:text-sm">Item ({orderItems.length})</h3>
                    <span className="font-black text-xs sm:text-sm">
                      {formatCurrency(orderItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0))}
                    </span>
                  </div>
                  <div className="space-y-1.5 sm:space-y-2 max-h-32 sm:max-h-40 overflow-y-auto">
                    {orderItems.map((item) => (
                      <div key={item.product.id} className="p-1.5 sm:p-2 rounded-lg bg-card">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] sm:text-xs font-medium truncate flex-1 mr-2">
                            {item.quantity}x {item.product.name}
                          </span>
                          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                            <div className="flex items-center gap-0.5 sm:gap-1">
                              <button
                                onClick={() => handleDecreaseItem(item.product.id)}
                                className="p-0.5 sm:p-1 text-muted-foreground hover:text-foreground active:text-foreground min-w-[24px] min-h-[24px] flex items-center justify-center"
                              >
                                <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              </button>
                              <span className="text-[11px] sm:text-xs font-bold w-5 text-center">{item.quantity}</span>
                              <button
                                onClick={() => handleAddItem(item.product)}
                                className="p-0.5 sm:p-1 text-muted-foreground hover:text-foreground active:text-foreground min-w-[24px] min-h-[24px] flex items-center justify-center"
                              >
                                <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              </button>
                            </div>
                            <span className="text-[10px] sm:text-xs font-bold">
                              {formatCurrency(item.product.price * item.quantity)}
                            </span>
                            <button
                              onClick={() => handleRemoveItem(item.product.id)}
                              className="p-0.5 sm:p-1 text-red-500 hover:text-red-600 active:text-red-700 min-w-[24px] min-h-[24px] flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          placeholder="Catatan (e.g., Kurang gula)"
                          value={item.notes}
                          onChange={(e) => handleUpdateNotes(item.product.id, e.target.value)}
                          className="w-full mt-1 px-2 py-1 text-[10px] sm:text-xs bg-secondary rounded border-0 outline-none min-h-[28px]"
                        />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2.5 sm:mt-3 pt-2.5 sm:pt-3 border-t border-border flex items-center gap-2">
                    <button
                      onClick={handleSubmitOrder}
                      disabled={orderItems.length === 0}
                      className="flex-1 px-4 sm:px-6 py-2 sm:py-2.5 bg-primary text-primary-foreground rounded-lg font-bold text-xs sm:text-sm hover:bg-primary/90 active:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
                    >
                      Kirim Pesanan
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
