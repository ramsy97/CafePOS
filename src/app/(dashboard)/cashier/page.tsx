'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  ShoppingCart,
  Minus,
  Plus,
  Trash2,
  CreditCard,
  Banknote,
  QrCode,
  Wallet,
  X,
  Printer,
  Table,
  CheckCircle,
  Send,
  Clock,
  ChefHat,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { formatCurrency, getElapsedMinutes } from '@/lib/utils';
import type { Product, PaymentMethod, CartItem } from '@/types';

type TabType = 'order' | 'payment';

export default function CashierPage() {
  const {
    products,
    categories,
    cart,
    tables,
    orders,
    payments,
    selectedTableId,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    setSelectedTable,
    createOrder,
    completePayment,
    addLoyaltyPoints,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<TabType>('order');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [cashAmount, setCashAmount] = useState('');
  const [lastOrderSnapshot, setLastOrderSnapshot] = useState<{
    orderNumber: string;
    items: CartItem[];
    total: number;
    method: PaymentMethod;
    date: Date;
    tableName: string | null;
    cashReceived: number | null;
    change: number | null;
  } | null>(null);
  const [selectedPaymentOrderId, setSelectedPaymentOrderId] = useState<string | null>(null);
  const [orderSentAnimation, setOrderSentAnimation] = useState(false);
  const [imgErrors, setImgErrors] = useState<Set<string>>(new Set());

  const capturedTotalRef = useRef<number>(0);

  const pendingPaymentOrders = orders.filter((o) => {
    const hasPayment = payments.some((p) => p.orderId === o.id && p.status === 'COMPLETED');
    if (hasPayment) return false;
    if (o.status === 'READY' || o.status === 'SERVED') return true;
    if (o.tableId) {
      const table = tables.find((t) => t.id === o.tableId);
      if (table?.status === 'WAITING_PAYMENT' && !['COMPLETED', 'CANCELLED'].includes(o.status)) return true;
    }
    return false;
  });
  const processingOrders = orders.filter(
    (o) => o.status === 'PENDING' || o.status === 'PROCESSING'
  );
  const activeOrders = [...pendingPaymentOrders, ...processingOrders];

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || product.categoryId === selectedCategory;
    return matchesSearch && matchesCategory && product.isAvailable;
  });

  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const displayTotal = showPayment ? capturedTotalRef.current : cartTotal;
  const change = cashAmount ? (parseFloat(cashAmount) || 0) - displayTotal : 0;

  const handleSendToKitchen = () => {
    if (cart.length === 0) return;
    capturedTotalRef.current = cartTotal;
    const order = createOrder();
    if (order) {
      setOrderSentAnimation(true);
      setTimeout(() => setOrderSentAnimation(false), 2000);
    }
  };

  const handleSelectOrderForPayment = (orderId: string) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;
    capturedTotalRef.current = order.totalAmount;
    setSelectedPaymentOrderId(orderId);
    setShowPayment(true);
  };

  const handlePayment = () => {
    if (!selectedPaymentOrderId) return;
    const orderTotal = capturedTotalRef.current;
    if (paymentMethod === 'CASH' && (parseFloat(cashAmount) || 0) < orderTotal) return;

    const order = orders.find((o) => o.id === selectedPaymentOrderId);
    const received = paymentMethod === 'CASH' ? (parseFloat(cashAmount) || 0) : orderTotal;
    const changeAmount = paymentMethod === 'CASH' ? Math.max(0, received - orderTotal) : 0;

    completePayment(selectedPaymentOrderId, paymentMethod);
    addLoyaltyPoints(Math.floor(orderTotal / 1000));

    const table = tables.find((t) => t.id === order?.tableId);
    setLastOrderSnapshot({
      orderNumber: order?.orderNumber || '',
      items: (order?.items || []).map((item) => ({
        product: item.product || { id: item.productId, name: 'Product', price: item.price, categoryId: '', isAvailable: true },
        quantity: item.quantity,
        notes: item.notes || '',
      })),
      total: orderTotal,
      method: paymentMethod,
      date: new Date(),
      tableName: table ? `Table ${table.number} - ${table.name}` : null,
      cashReceived: received,
      change: changeAmount,
    });

    setShowPayment(false);
    setShowReceipt(true);
    setSelectedPaymentOrderId(null);
    setCashAmount('');
    setPaymentMethod('CASH');
  };

  const handleCancelPayment = () => {
    setShowPayment(false);
    setSelectedPaymentOrderId(null);
    setCashAmount('');
    setPaymentMethod('CASH');
  };

  const handlePrint = () => {
    window.print();
  };

  const CartPanel = () => (
    <div className="flex flex-col h-full">
      <div className="p-3 sm:p-4 border-b border-border space-y-2 sm:space-y-0">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm sm:text-base">Pesanan</h2>
          {cart.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs text-red-500 hover:text-red-600 active:text-red-700 min-h-[32px] flex items-center"
            >
              Hapus Semua
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Table className="w-4 h-4 text-muted-foreground shrink-0" />
          <select
            value={selectedTableId || ''}
            onChange={(e) => setSelectedTable(e.target.value || null)}
            className="flex-1 bg-secondary rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm border-0 outline-none min-w-0 min-h-[36px]"
          >
            <option value="">Takeaway</option>
            {tables
              .filter((t) => t.status === 'AVAILABLE')
              .map((table) => (
                <option key={table.id} value={table.id}>
                  #{table.number} {table.name}
                </option>
              ))}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 sm:p-3 md:p-4">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-8">
            <ShoppingCart className="w-10 h-10 sm:w-12 sm:h-12 mb-3 opacity-50" />
            <p className="font-medium text-sm">Belum ada item</p>
            <p className="text-xs sm:text-sm">Klik menu untuk menambahkan</p>
          </div>
        ) : (
          <div className="space-y-2 sm:space-y-3">
            {cart.map((item) => (
              <motion.div
                key={item.product.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="p-2.5 sm:p-3 rounded-lg bg-secondary/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-xs sm:text-sm truncate">{item.product.name}</p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">
                      {formatCurrency(item.product.price)}
                    </p>
                    {item.notes && (
                      <p className="text-[10px] sm:text-xs text-muted-foreground italic truncate">{item.notes}</p>
                    )}
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="p-1 text-red-500 hover:text-red-600 shrink-0 min-w-[32px] min-h-[32px] flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-2 gap-2">
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button
                      onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                      className="p-1 rounded bg-background hover:bg-secondary active:bg-secondary/80 min-w-[32px] min-h-[32px] flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    <span className="w-6 sm:w-8 text-center font-bold text-xs sm:text-sm">{item.quantity}</span>
                    <button
                      onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                      className="p-1 rounded bg-background hover:bg-secondary active:bg-secondary/80 min-w-[32px] min-h-[32px] flex items-center justify-center"
                    >
                      <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  </div>
                  <p className="font-bold text-xs sm:text-sm whitespace-nowrap">
                    {formatCurrency(item.product.price * item.quantity)}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 border-t border-border space-y-1.5 sm:space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm text-muted-foreground">Item</span>
          <span className="text-xs sm:text-sm font-medium">{cart.reduce((s, i) => s + i.quantity, 0)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-semibold text-sm sm:text-base">Total</span>
          <span className="font-black text-sm sm:text-base">{formatCurrency(cartTotal)}</span>
        </div>
        <button
          onClick={handleSendToKitchen}
          disabled={cart.length === 0}
          className="w-full py-2.5 sm:py-3 rounded-xl bg-green-500 text-white font-bold text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-600 active:bg-green-700 transition-colors flex items-center justify-center gap-2 min-h-[44px]"
        >
          <Send className="w-4 h-4 sm:w-5 sm:h-5" />
          Kirim ke Dapur
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)]">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="p-2.5 sm:p-3 md:p-4 border-b border-border space-y-2 sm:space-y-3">
          <div className="flex gap-1.5 sm:gap-2 bg-secondary rounded-lg p-1">
            <button
              onClick={() => setActiveTab('order')}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${
                activeTab === 'order'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'hover:bg-secondary/80 active:bg-secondary/60'
              }`}
            >
              <ShoppingCart className="w-4 h-4 inline mr-1 sm:mr-1.5" />
              Pesan
            </button>
            <button
              onClick={() => setActiveTab('payment')}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors relative min-h-[40px] ${
                activeTab === 'payment'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'hover:bg-secondary/80 active:bg-secondary/60'
              }`}
            >
              <CreditCard className="w-4 h-4 inline mr-1 sm:mr-1.5" />
              Bayar
              {activeOrders.length > 0 && (
                <span className="absolute -top-1 -right-1 sm:-top-1.5 sm:-right-1.5 bg-red-500 text-white text-[9px] sm:text-[10px] font-bold rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center animate-pulse">
                  {activeOrders.length}
                </span>
              )}
            </button>
          </div>

          {activeTab === 'order' && (
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Cari menu..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 sm:py-2.5 bg-secondary rounded-lg border-0 focus:ring-2 focus:ring-primary/50 outline-none text-xs sm:text-sm min-h-[40px]"
                />
              </div>
              <div className="flex gap-1.5 sm:gap-2 overflow-x-auto pb-1 scrollbar-hide">
                <button
                  onClick={() => setSelectedCategory(null)}
                  className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-xs font-medium whitespace-nowrap transition-colors min-h-[32px] ${
                    !selectedCategory
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-secondary hover:bg-secondary/80 active:bg-secondary/60'
                  }`}
                >
                  Semua
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-xs font-medium whitespace-nowrap transition-colors min-h-[32px] ${
                      selectedCategory === cat.id
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'bg-secondary hover:bg-secondary/80 active:bg-secondary/60'
                    }`}
                  >
                    {cat.icon} {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'order' && (
            <motion.div
              key="order"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 overflow-y-auto p-2.5 sm:p-3 md:p-4"
            >
              {orderSentAnimation && (
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="mb-3 sm:mb-4 p-3 sm:p-4 rounded-xl bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700 flex items-center gap-2.5 sm:gap-3"
                >
                  <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-green-600 shrink-0" />
                  <div>
                    <p className="font-bold text-xs sm:text-sm text-green-700 dark:text-green-300">Terkirim ke dapur!</p>
                    <p className="text-[10px] sm:text-xs text-green-600 dark:text-green-400">Dapur akan segera memproses.</p>
                  </div>
                </motion.div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
                {filteredProducts.map((product) => (
                  <motion.button
                    key={product.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => addToCart(product)}
                    className="p-2.5 sm:p-3 md:p-4 rounded-xl bg-card border border-border text-left card-hover active:scale-95"
                  >
                    <div className="w-full aspect-square rounded-lg bg-secondary mb-2 sm:mb-3 overflow-hidden relative">
                      {product.image && !imgErrors.has(product.id) ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={() => setImgErrors((prev) => new Set(prev).add(product.id))}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-2xl sm:text-3xl md:text-4xl">
                          {categories.find((c) => c.id === product.categoryId)?.icon || '🍽️'}
                        </div>
                      )}
                    </div>
                    <h3 className="font-semibold text-[11px] sm:text-xs md:text-sm truncate">{product.name}</h3>
                    <p className="text-[10px] sm:text-xs text-muted-foreground truncate mt-0.5">
                      {product.description}
                    </p>
                    <p className="mt-1 sm:mt-1.5 font-black text-primary text-xs sm:text-sm">{formatCurrency(product.price)}</p>
                  </motion.button>
                ))}
              </div>
              {filteredProducts.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Search className="w-10 h-10 mb-3 opacity-50" />
                  <p className="font-medium text-sm">Menu tidak ditemukan</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'payment' && (
            <motion.div
              key="payment"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 overflow-y-auto p-2.5 sm:p-3 md:p-4"
            >
              {activeOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-12">
                  <Clock className="w-12 h-12 sm:w-16 sm:h-16 mb-3 sm:mb-4 opacity-50" />
                  <p className="font-medium text-sm sm:text-lg">Belum ada pesanan</p>
                  <p className="text-xs sm:text-sm mt-1 text-center px-4">Pesanan baru akan muncul setelah dikirim</p>
                </div>
              ) : (
                <div className="space-y-4 sm:space-y-5">
                  {pendingPaymentOrders.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2 sm:mb-3">
                        <CreditCard className="w-4 h-4 text-green-500" />
                        <h3 className="font-bold text-sm sm:text-base text-green-600">Siap Bayar ({pendingPaymentOrders.length})</h3>
                      </div>
                      <div className="space-y-2.5 sm:space-y-3">
                        {pendingPaymentOrders.map((order) => {
                          const table = tables.find((t) => t.id === order.tableId);
                          const elapsed = getElapsedMinutes(order.createdAt);
                          return (
                            <motion.div
                              key={order.id}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="p-3 sm:p-4 rounded-xl bg-card border border-green-200 dark:border-green-800"
                            >
                              <div className="flex items-start justify-between mb-2 sm:mb-3">
                                <div>
                                  <div className="flex items-center gap-1.5 sm:gap-2">
                                    <span className="font-bold text-sm sm:text-lg">
                                      {table ? `#${table.number}` : 'Takeaway'}
                                    </span>
                                    <span className="text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-full font-bold bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300">
                                      {order.status === 'READY' ? 'Siap Disajikan' : 'Sudah Disajikan'}
                                    </span>
                                  </div>
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">{order.orderNumber}</p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                                  <span className="text-[10px] sm:text-xs text-muted-foreground">{elapsed}m</span>
                                </div>
                              </div>

                              <div className="space-y-1 mb-2.5 sm:mb-3">
                                {order.items.map((item) => (
                                  <div key={item.id} className="flex items-center justify-between text-[11px] sm:text-xs">
                                    <span className="text-muted-foreground truncate mr-2">
                                      {item.quantity}x {item.product?.name || 'Product'}
                                    </span>
                                    <span className="font-medium shrink-0">{formatCurrency(item.price * item.quantity)}</span>
                                  </div>
                                ))}
                              </div>

                              <div className="flex items-center justify-between pt-2.5 sm:pt-3 border-t border-border">
                                <p className="font-black text-sm sm:text-lg">{formatCurrency(order.totalAmount)}</p>
                                <button
                                  onClick={() => handleSelectOrderForPayment(order.id)}
                                  className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-green-500 text-white rounded-lg font-bold text-xs sm:text-sm hover:bg-green-600 active:bg-green-700 transition-colors min-h-[40px]"
                                >
                                  <CreditCard className="w-4 h-4" />
                                  Bayar
                                </button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {processingOrders.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2 sm:mb-3">
                        <ChefHat className="w-4 h-4 text-blue-500" />
                        <h3 className="font-bold text-sm sm:text-base text-blue-600">Sedang Dikerjakan ({processingOrders.length})</h3>
                      </div>
                      <div className="space-y-2.5 sm:space-y-3">
                        {processingOrders.map((order) => {
                          const table = tables.find((t) => t.id === order.tableId);
                          const elapsed = getElapsedMinutes(order.createdAt);
                          return (
                            <motion.div
                              key={order.id}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="p-3 sm:p-4 rounded-xl bg-card border border-blue-200 dark:border-blue-800 opacity-75"
                            >
                              <div className="flex items-start justify-between mb-2 sm:mb-3">
                                <div>
                                  <div className="flex items-center gap-1.5 sm:gap-2">
                                    <span className="font-bold text-sm sm:text-lg">
                                      {table ? `#${table.number}` : 'Takeaway'}
                                    </span>
                                    <span className="text-[10px] sm:text-xs px-1.5 sm:px-2 py-0.5 rounded-full font-bold bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                                      {order.status === 'PENDING' ? 'Menunggu' : 'Masak'}
                                    </span>
                                  </div>
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">{order.orderNumber}</p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <Clock className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                                  <span className="text-[10px] sm:text-xs text-muted-foreground">{elapsed}m</span>
                                </div>
                              </div>

                              <div className="space-y-1 mb-2.5 sm:mb-3">
                                {order.items.map((item) => (
                                  <div key={item.id} className="flex items-center justify-between text-[11px] sm:text-xs">
                                    <span className="text-muted-foreground truncate mr-2">
                                      {item.quantity}x {item.product?.name || 'Product'}
                                    </span>
                                    <span className="font-medium shrink-0">{formatCurrency(item.price * item.quantity)}</span>
                                  </div>
                                ))}
                              </div>

                              <div className="flex items-center justify-end pt-2.5 sm:pt-3 border-t border-border">
                                <p className="font-black text-sm sm:text-lg">{formatCurrency(order.totalAmount)}</p>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="lg:hidden p-2.5 sm:p-3 border-t border-border bg-card">
          <button
            onClick={() => setShowCart(true)}
            className="w-full py-2.5 sm:py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm sm:text-base flex items-center justify-center gap-2 min-h-[48px]"
          >
            <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Keranjang ({cart.length})</span>
            <span className="font-black">{formatCurrency(cartTotal)}</span>
          </button>
        </div>
      </div>

      <div className="hidden lg:flex w-72 xl:w-80 2xl:w-96 border-l border-border bg-card flex-col">
        <CartPanel />
      </div>

      <AnimatePresence>
        {showCart && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={() => setShowCart(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute right-0 top-0 bottom-0 w-full sm:w-[85%] sm:max-w-sm bg-card"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-3 sm:p-4 border-b border-border">
                <h2 className="font-bold text-sm sm:text-base">Keranjang</h2>
                <button
                  onClick={() => setShowCart(false)}
                  className="p-2 rounded-lg hover:bg-secondary min-w-[36px] min-h-[36px] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)]">
                <CartPanel />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPayment && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4"
          >
            <motion.div
              initial={{ y: '100%', scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              exit={{ y: '100%', scale: 0.95 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-full sm:max-w-md p-4 sm:p-5 md:p-6 bg-card sm:rounded-2xl rounded-t-2xl shadow-2xl border border-border max-h-[90dvh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4 sm:mb-6">
                <h2 className="text-lg sm:text-xl font-bold">Pembayaran</h2>
                <button
                  onClick={handleCancelPayment}
                  className="p-2 rounded-lg hover:bg-secondary min-w-[36px] min-h-[36px] flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mb-4 sm:mb-6">
                <p className="text-xs sm:text-sm text-muted-foreground">Total</p>
                <p className="text-xl sm:text-2xl md:text-3xl font-black">{formatCurrency(displayTotal)}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4 sm:mb-6">
                {[
                  { method: 'CASH' as const, icon: <Banknote className="w-4 h-4 sm:w-5 sm:h-5" />, label: 'Tunai' },
                  { method: 'QRIS' as const, icon: <QrCode className="w-4 h-4 sm:w-5 sm:h-5" />, label: 'QRIS' },
                  { method: 'CREDIT_CARD' as const, icon: <CreditCard className="w-4 h-4 sm:w-5 sm:h-5" />, label: 'Kartu' },
                  { method: 'E_WALLET' as const, icon: <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />, label: 'E-Wallet' },
                ].map(({ method, icon, label }) => (
                  <button
                    key={method}
                    onClick={() => setPaymentMethod(method)}
                    className={`flex items-center gap-2 p-3 sm:p-3.5 rounded-xl border-2 transition-all min-h-[48px] ${
                      paymentMethod === method
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-border hover:border-primary/50 active:bg-secondary/50'
                    }`}
                  >
                    {icon}
                    <span className="font-medium text-xs sm:text-sm">{label}</span>
                  </button>
                ))}
              </div>

              {paymentMethod === 'CASH' && (
                <div className="mb-4 sm:mb-6">
                  <label className="text-xs sm:text-sm text-muted-foreground">Uang Diterima</label>
                  <input
                    type="number"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(e.target.value)}
                    placeholder="Masukkan jumlah"
                    className="w-full mt-2 px-3 sm:px-4 py-2.5 sm:py-3 bg-secondary rounded-lg border-0 outline-none text-base sm:text-lg font-bold min-h-[48px]"
                  />
                  {cashAmount && (
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-xs sm:text-sm text-muted-foreground">
                        {change >= 0 ? 'Kembalian' : 'Kurang'}
                      </span>
                      <span className={`font-bold text-sm sm:text-base ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(Math.abs(change))}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {paymentMethod === 'QRIS' && (
                <div className="mb-4 sm:mb-6 p-4 sm:p-6 bg-white rounded-xl flex flex-col items-center">
                  <div className="w-36 h-36 sm:w-40 sm:h-40 md:w-48 md:h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                    <QrCode className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 text-gray-800" />
                  </div>
                  <p className="mt-3 sm:mt-4 text-xs sm:text-sm text-gray-600">Scan QR untuk bayar</p>
                  <p className="font-bold text-gray-800 text-sm sm:text-base">{formatCurrency(displayTotal)}</p>
                </div>
              )}

              {paymentMethod === 'CREDIT_CARD' && (
                <div className="mb-4 sm:mb-6 space-y-2.5 sm:space-y-3">
                  <input type="text" placeholder="Nomor Kartu" className="w-full px-3 sm:px-4 py-2.5 sm:py-3 bg-secondary rounded-lg border-0 outline-none text-xs sm:text-sm min-h-[48px]" />
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    <input type="text" placeholder="MM/YY" className="px-3 sm:px-4 py-2.5 sm:py-3 bg-secondary rounded-lg border-0 outline-none text-xs sm:text-sm min-h-[48px]" />
                    <input type="text" placeholder="CVV" className="px-3 sm:px-4 py-2.5 sm:py-3 bg-secondary rounded-lg border-0 outline-none text-xs sm:text-sm min-h-[48px]" />
                  </div>
                </div>
              )}

              <button
                onClick={handlePayment}
                disabled={paymentMethod === 'CASH' && (parseFloat(cashAmount) || 0) < displayTotal}
                className="w-full py-3 rounded-xl bg-green-500 text-white font-bold text-sm sm:text-base hover:bg-green-600 active:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[48px]"
              >
                {paymentMethod === 'CASH' && (parseFloat(cashAmount) || 0) < displayTotal
                  ? 'Uang Tidak Cukup'
                  : `Bayar ${formatCurrency(displayTotal)}`}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showReceipt && lastOrderSnapshot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="w-full max-w-xs sm:max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="print-receipt p-4 sm:p-6">
                <div className="header text-center">
                  <h2 className="text-lg sm:text-xl font-bold">CafePOS</h2>
                  <p className="text-xs sm:text-sm text-gray-600">Terima kasih atas pesanan Anda!</p>
                </div>
                <div className="divider border-t border-dashed border-gray-300 my-3 sm:my-4" />
                <div className="text-xs sm:text-sm text-gray-600 mb-2">
                  <p>{lastOrderSnapshot.orderNumber}</p>
                  {lastOrderSnapshot.tableName && <p>{lastOrderSnapshot.tableName}</p>}
                  <p>{lastOrderSnapshot.date.toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
                  <p>{lastOrderSnapshot.date.toLocaleTimeString('id-ID')}</p>
                </div>
                <div className="space-y-1.5 sm:space-y-2 my-3 sm:my-4">
                  {lastOrderSnapshot.items.map((item, index) => (
                    <div key={index} className="flex justify-between text-xs sm:text-sm">
                      <span>
                        {item.quantity}x {item.product.name}
                      </span>
                      <span>{formatCurrency(item.product.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="divider border-t border-dashed border-gray-300 my-3 sm:my-4" />
                <div className="flex justify-between font-black text-base sm:text-lg">
                  <span>Total</span>
                  <span>{formatCurrency(lastOrderSnapshot.total)}</span>
                </div>
                <div className="mt-3 sm:mt-4 text-xs sm:text-sm text-gray-600 space-y-1">
                  <p>Pembayaran: {lastOrderSnapshot.method.replace('_', ' ')}</p>
                  {lastOrderSnapshot.method === 'CASH' && lastOrderSnapshot.cashReceived !== null && (
                    <>
                      <p>Tunai: {formatCurrency(lastOrderSnapshot.cashReceived)}</p>
                      {lastOrderSnapshot.change !== null && lastOrderSnapshot.change > 0 && (
                        <p>Kembalian: {formatCurrency(lastOrderSnapshot.change)}</p>
                      )}
                    </>
                  )}
                  <p className="font-bold">Status: LUNAS</p>
                </div>
                <div className="mt-3 sm:mt-4 text-center text-[10px] sm:text-xs text-gray-400">
                  Powered by CafePOS
                </div>
              </div>
              <div className="p-3 sm:p-4 bg-gray-50 flex gap-2 no-print">
                <button
                  onClick={handlePrint}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 sm:py-3 bg-primary text-primary-foreground rounded-xl font-bold text-xs sm:text-sm hover:bg-primary/90 min-h-[44px]"
                >
                  <Printer className="w-4 h-4" />
                  Cetak
                </button>
                <button
                  onClick={() => {
                    setShowReceipt(false);
                    setLastOrderSnapshot(null);
                  }}
                  className="px-3 sm:px-4 py-2.5 sm:py-3 bg-secondary rounded-xl font-bold text-xs sm:text-sm hover:bg-secondary/80 active:bg-secondary/60 min-h-[44px]"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
