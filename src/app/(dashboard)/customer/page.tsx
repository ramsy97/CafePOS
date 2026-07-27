'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Coffee,
  Star,
  Clock,
  Calendar,
  CheckCircle,
  Search,
  Users,
  Phone,
  Gift,
  XCircle,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Table,
  CreditCard,
  Banknote,
  QrCode,
  Wallet,
  Printer,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { OrderStatus, PaymentMethod, CartItem } from '@/types';

const ORDER_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'PENDING', label: 'Order Placed' },
  { status: 'PROCESSING', label: 'Preparing' },
  { status: 'READY', label: 'Ready' },
  { status: 'SERVED', label: 'Served' },
  { status: 'COMPLETED', label: 'Completed' },
  { status: 'CANCELLED', label: 'Cancelled' },
];

const TIME_SLOTS = [
  '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30',
  '16:00', '16:30', '17:00', '17:30', '18:00', '18:30',
  '19:00', '19:30',
];

const formatTime = (t: string) => {
  const [h, m] = t.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return `${h12}:${m} ${ampm}`;
};

export default function CustomerPage() {
  const [mounted] = useState(() => true);
  const {
    products,
    categories,
    tables,
    orders,
    bookings,
    cart,
    selectedTableId,
    loyaltyPoints,
    addBooking,
    redeemLoyaltyPoints,
    updateBookingStatus,
    updateTableStatus,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    setSelectedTable,
    createOrder,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<'menu' | 'booking' | 'loyalty' | 'tracking'>('menu');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showCartPanel, setShowCartPanel] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [lastOrderNumber, setLastOrderNumber] = useState('');
  const [showPayment, setShowPayment] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS');
  const [paymentTotal, setPaymentTotal] = useState(0);
  const [imgErrors, setImgErrors] = useState<Set<string>>(new Set());
  const [lastOrderSnapshot, setLastOrderSnapshot] = useState<{
    orderNumber: string;
    items: CartItem[];
    total: number;
    method: PaymentMethod;
    date: Date;
    cashReceived: number | null;
    change: number | null;
  } | null>(null);

  const filteredProducts = selectedCategory
    ? products.filter((p) => p.categoryId === selectedCategory)
    : products;

  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleOrderAndPay = () => {
    if (cart.length === 0) return;
    setPaymentTotal(cartTotal);
    setShowPayment(true);
  };

  const handleConfirmPayment = useCallback(() => {
    const payTime = Date.now();
    const order = createOrder();
    if (!order) return;

    const state = useAppStore.getState();
    const newPayment = {
      id: `pay-${payTime}`,
      orderId: order.id,
      amount: paymentTotal,
      method: paymentMethod,
      status: 'COMPLETED' as const,
      reference: `${paymentMethod}-${payTime}`,
      createdAt: new Date(payTime),
    };

    const updatedIngredients = [...state.ingredients];
    const stockMovementsToAdd: { id: string; ingredientId: string; type: 'PRODUCTION'; quantity: number; notes: string; createdAt: Date }[] = [];

    let movementCounter = 0;
    order.items.forEach((item) => {
      const productRecipes = state.recipes.filter((r) => r.productId === item.productId);
      productRecipes.forEach((recipe) => {
        const idx = updatedIngredients.findIndex((i) => i.id === recipe.ingredientId);
        if (idx >= 0) {
          const deduction = recipe.quantity * item.quantity;
          updatedIngredients[idx] = {
            ...updatedIngredients[idx],
            stock: Math.max(0, updatedIngredients[idx].stock - deduction),
          };
          stockMovementsToAdd.push({
            id: `sm-${payTime}-${movementCounter++}`,
            ingredientId: recipe.ingredientId,
            type: 'PRODUCTION',
            quantity: -deduction,
            notes: `Used in ${item.quantity}x ${item.product?.name || 'product'}`,
            createdAt: new Date(payTime),
          });
        }
      });
    });

    useAppStore.setState({
      payments: [...state.payments, newPayment],
      ingredients: updatedIngredients,
      stockMovements: [...state.stockMovements, ...stockMovementsToAdd],
    });

    const tableName = order.tableId
      ? `Meja ${tables.find((t) => t.id === order.tableId)?.number || ''}`
      : null;

    setLastOrderSnapshot({
      orderNumber: order.orderNumber,
      items: order.items.map((item) => ({
        product: item.product || { id: item.productId, name: 'Product', price: item.price, categoryId: '', isAvailable: true },
        quantity: item.quantity,
        notes: item.notes || '',
      })),
      total: paymentTotal,
      method: paymentMethod,
      date: new Date(),
      cashReceived: paymentMethod === 'CASH' ? paymentTotal : null,
      change: 0,
    });
    setLastOrderNumber(order.orderNumber);
    setOrderSuccess(true);
    setShowCartPanel(false);
    setShowPayment(false);
    setShowReceipt(true);
    setTimeout(() => setOrderSuccess(false), 4000);
  }, [paymentMethod, paymentTotal, createOrder, tables]);

  const handlePrint = () => {
    window.print();
  };

  const renderCartPanel = () => (
    <div className="flex flex-col h-full">
      <div className="p-3 sm:p-4 border-b border-border space-y-2 sm:space-y-0">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm sm:text-base">Your Order</h2>
          {cart.length > 0 && (
            <button onClick={clearCart} className="text-xs text-red-500 hover:text-red-600 min-h-[32px] flex items-center">
              Clear All
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Table className="w-4 h-4 text-muted-foreground shrink-0" />
          <select
            value={selectedTableId || ''}
            onChange={(e) => setSelectedTable(e.target.value || null)}
            className="flex-1 bg-secondary rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm border-0 outline-none min-h-[36px]"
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

      <div className="flex-1 overflow-y-auto p-2.5 sm:p-4">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <ShoppingCart className="w-10 h-10 sm:w-12 sm:h-12 mb-3 opacity-50" />
            <p className="font-medium text-sm">Cart is empty</p>
            <p className="text-xs">Tap menu items to add</p>
          </div>
        ) : (
          <div className="space-y-2 sm:space-y-3">
            {cart.map((item) => (
              <div key={item.product.id} className="p-2.5 sm:p-3 rounded-lg bg-secondary/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-xs sm:text-sm truncate">{item.product.name}</p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">{formatCurrency(item.product.price)}</p>
                    {item.notes && (
                      <p className="text-[10px] sm:text-xs text-muted-foreground italic truncate">{item.notes}</p>
                    )}
                  </div>
                  <button onClick={() => removeFromCart(item.product.id)} className="p-1 text-red-500 hover:text-red-600 shrink-0 min-w-[32px] min-h-[32px] flex items-center justify-center">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-2 gap-2">
                  <div className="flex items-center gap-1 sm:gap-2">
                    <button onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)} className="p-1 rounded bg-background hover:bg-secondary min-w-[32px] min-h-[32px] flex items-center justify-center">
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 sm:w-8 text-center font-bold text-xs sm:text-sm">{item.quantity}</span>
                    <button onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)} className="p-1 rounded bg-background hover:bg-secondary min-w-[32px] min-h-[32px] flex items-center justify-center">
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-bold text-xs sm:text-sm whitespace-nowrap">{formatCurrency(item.product.price * item.quantity)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4 border-t border-border space-y-1.5 sm:space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs sm:text-sm text-muted-foreground">Items</span>
          <span className="text-xs sm:text-sm font-medium">{cart.reduce((s, i) => s + i.quantity, 0)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-semibold text-sm sm:text-base">Total</span>
          <span className="font-black text-sm sm:text-base">{formatCurrency(cartTotal)}</span>
        </div>
        <button
          onClick={handleOrderAndPay}
          disabled={cart.length === 0}
          className="w-full py-2.5 sm:py-3 rounded-xl bg-green-500 text-white font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-green-600 active:bg-green-700 transition-colors flex items-center justify-center gap-2 min-h-[44px]"
        >
          <CreditCard className="w-4 h-5" />
          Order & Pay
        </button>
      </div>
    </div>
  );

  const [bookingForm, setBookingForm] = useState({
    name: '',
    phone: '',
    date: '',
    time: '',
    guests: 2,
    tableId: '',
  });
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleBooking = () => {
    if (!bookingForm.name || !bookingForm.date || !bookingForm.time || isSubmitting) return;
    setIsSubmitting(true);
    const [y, m, d] = bookingForm.date.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    addBooking({
      tableId: bookingForm.tableId || undefined,
      name: bookingForm.name,
      phone: bookingForm.phone || undefined,
      date,
      time: bookingForm.time,
      guests: bookingForm.guests,
      status: 'CONFIRMED',
    });
    setBookingSuccess(true);
    setBookingForm({ name: '', phone: '', date: '', time: '', guests: 2, tableId: '' });
    setTimeout(() => {
      setBookingSuccess(false);
      setIsSubmitting(false);
    }, 3000);
  };

  const getTier = (pts: number) => {
    if (pts >= 1000) return { name: 'Gold', color: 'from-yellow-500 to-amber-600', icon: '🏆' };
    if (pts >= 500) return { name: 'Silver', color: 'from-gray-400 to-gray-600', icon: '🥈' };
    return { name: 'Bronze', color: 'from-orange-400 to-orange-600', icon: '🥉' };
  };

  const tier = getTier(loyaltyPoints);

  const [trackOrderNum, setTrackOrderNum] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<typeof orders[0] | null>(null);
  const [trackSearched, setTrackSearched] = useState(false);
  const [redeemSuccess, setRedeemSuccess] = useState<string | null>(null);

  const handleTrack = () => {
    setTrackSearched(true);
    const found = orders.find(
      (o) => o.orderNumber.toLowerCase() === trackOrderNum.trim().toLowerCase()
    );
    setTrackedOrder(found || null);
  };

  const clearTrackSearch = () => {
    setTrackSearched(false);
    setTrackedOrder(null);
    setTrackOrderNum('');
  };

  const getStepIndex = (status: OrderStatus) => {
    if (status === 'CANCELLED') return -1;
    const idx = ORDER_STEPS.findIndex((s) => s.status === status);
    return idx >= 0 ? idx : 0;
  };

  const todayStr = new Date().toISOString().split('T')[0];

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground p-4 md:p-6">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-xl md:text-2xl font-bold">CafePOS</h1>
            <p className="text-xs md:text-sm text-primary-foreground/80">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground p-4 md:p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl md:text-2xl font-bold">CafePOS</h1>
              <p className="text-xs md:text-sm text-primary-foreground/80">Digital Menu & Ordering</p>
            </div>
            <div className="flex items-center gap-2 md:gap-4">
              <button
                onClick={() => setActiveTab('tracking')}
                className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors"
              >
                <Clock className="w-5 h-5" />
              </button>
              <button
                onClick={() => setActiveTab('loyalty')}
                className="p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-colors relative"
              >
                <Star className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 min-w-[1rem] h-4 px-1 bg-yellow-400 text-xs font-bold rounded-full flex items-center justify-center overflow-hidden">
                  {loyaltyPoints > 9999 ? '9999+' : loyaltyPoints}
                </span>
              </button>
            </div>
          </div>

          <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
            {[
              { key: 'menu' as const, label: 'Menu', icon: <Coffee className="w-4 h-4" /> },
              { key: 'booking' as const, label: 'Book', icon: <Calendar className="w-4 h-4" /> },
              { key: 'loyalty' as const, label: 'Loyalty', icon: <Star className="w-4 h-4" /> },
              { key: 'tracking' as const, label: 'Orders', icon: <Clock className="w-4 h-4" /> },
            ].map(({ key, label, icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`flex items-center gap-1.5 md:gap-2 px-3 md:px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-colors ${
                  activeTab === key
                    ? 'bg-white text-primary'
                    : 'bg-white/20 hover:bg-white/30'
                }`}
              >
                {icon}
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 md:p-6">
        {activeTab === 'menu' && (
          <div className="space-y-4 md:space-y-6">
            <div className="flex gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedCategory(null)}
                className={`px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-medium whitespace-nowrap transition-colors ${
                  !selectedCategory
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary'
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-medium whitespace-nowrap transition-colors ${
                    selectedCategory === cat.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary'
                  }`}
                >
                  {cat.icon} {cat.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              <AnimatePresence mode="popLayout">
                {filteredProducts.map((product, index) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ delay: Math.min(index * 0.05, 0.5) }}
                    className={`p-3 md:p-4 rounded-2xl bg-card border border-border ${
                      !product.isAvailable ? 'opacity-50' : 'card-hover'
                    }`}
                  >
                    <div className="w-full h-24 md:h-32 rounded-xl bg-secondary mb-2 md:mb-3 overflow-hidden">
                      {product.image && !imgErrors.has(product.id) ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={() => setImgErrors((prev) => new Set(prev).add(product.id))}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-4xl md:text-5xl">
                          {categories.find((c) => c.id === product.categoryId)?.icon || '🍽️'}
                        </div>
                      )}
                    </div>
                    <h3 className="font-semibold text-sm md:text-base truncate">{product.name}</h3>
                    <p className="text-xs md:text-sm text-muted-foreground line-clamp-2">
                      {product.description}
                    </p>
                    <div className="flex items-center justify-between mt-2 md:mt-3">
                      <p className="font-bold text-primary text-sm md:text-base">{formatCurrency(product.price)}</p>
                      {product.isAvailable ? (
                        <button
                          onClick={() => addToCart(product)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 active:bg-primary/80 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add
                        </button>
                      ) : (
                        <span className="px-2 py-1 rounded-md text-xs font-medium bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300">
                          Sold Out
                        </span>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {filteredProducts.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Coffee className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="font-medium">No products available</p>
                <p className="text-sm">Check back later or try another category</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'booking' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-md mx-auto"
          >
            <div className="p-4 md:p-6 rounded-2xl bg-card border border-border">
              <h2 className="text-lg md:text-xl font-bold mb-4 md:mb-6">Reserve a Table</h2>

              <div className="space-y-3 md:space-y-4">
                <div>
                  <label className="text-sm font-medium">
                    Name <span className="text-destructive">*</span>
                  </label>
                  <input
                    type="text"
                    value={bookingForm.name}
                    onChange={(e) => setBookingForm({ ...bookingForm, name: e.target.value })}
                    placeholder="Your name"
                    className="w-full mt-1 px-4 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Phone</label>
                  <input
                    type="tel"
                    value={bookingForm.phone}
                    onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })}
                    placeholder="Phone number"
                    className="w-full mt-1 px-4 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  <div>
                    <label className="text-sm font-medium">
                      Date <span className="text-destructive">*</span>
                    </label>
                    <input
                      type="date"
                      value={bookingForm.date}
                      onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                      min={todayStr}
                      className="w-full mt-1 px-3 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">
                      Time <span className="text-destructive">*</span>
                    </label>
                    <select
                      value={bookingForm.time}
                      onChange={(e) => setBookingForm({ ...bookingForm, time: e.target.value })}
                      className="w-full mt-1 px-3 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                    >
                      <option value="">Select</option>
                      {TIME_SLOTS.map((t) => (
                        <option key={t} value={t}>{formatTime(t)}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 md:gap-4">
                  <div>
                    <label className="text-sm font-medium">Guests</label>
                    <select
                      value={bookingForm.guests}
                      onChange={(e) => setBookingForm({ ...bookingForm, guests: Number(e.target.value) })}
                      className="w-full mt-1 px-3 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? 'Guest' : 'Guests'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium">Preferred Table</label>
                    <select
                      value={bookingForm.tableId}
                      onChange={(e) => setBookingForm({ ...bookingForm, tableId: e.target.value })}
                      className="w-full mt-1 px-3 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                    >
                      <option value="">Any</option>
                      {tables
                        .filter((t) => t.status === 'AVAILABLE' && (t.seats >= bookingForm.guests || bookingForm.guests === 0))
                        .map((table) => (
                          <option key={table.id} value={table.id}>
                            Table {table.number} — {table.name} ({table.seats} seats)
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>

              <button
                onClick={handleBooking}
                disabled={!bookingForm.name || !bookingForm.date || !bookingForm.time || isSubmitting}
                className="w-full mt-4 md:mt-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Submitting...' : 'Reserve Now'}
              </button>

              <AnimatePresence>
                {bookingSuccess && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="mt-3 p-3 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    Reservation submitted successfully!
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {bookings.length > 0 && (
              <div className="mt-4 md:mt-6 p-4 md:p-6 rounded-2xl bg-card border border-border">
                <h3 className="font-semibold mb-3 md:mb-4 text-sm md:text-base flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Your Reservations
                </h3>
                <div className="space-y-3">
                  {bookings.map((bk) => (
                    <div key={bk.id} className="p-3 rounded-lg bg-secondary/50">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-sm">{bk.name}</p>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          bk.status === 'CONFIRMED'
                            ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300'
                            : 'bg-secondary text-muted-foreground'
                        }`}>
                          {bk.status}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-muted-foreground space-y-0.5">
                        <p className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(bk.date)} at {formatTime(bk.time)}
                        </p>
                        <p className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {bk.guests} guest{bk.guests > 1 ? 's' : ''}
                          {bk.phone && (
                            <span className="ml-2 flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {bk.phone}
                            </span>
                          )}
                        </p>
                      </div>
                      {bk.status === 'CONFIRMED' && (
                        <button
                          onClick={() => {
                            updateBookingStatus(bk.id, 'CANCELLED');
                            if (bk.tableId) {
                              updateTableStatus(bk.tableId, 'AVAILABLE');
                            }
                          }}
                          className="mt-2 px-3 py-1 rounded-lg text-xs font-medium bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50 transition-colors"
                        >
                          Cancel Reservation
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'loyalty' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-md mx-auto"
          >
            <div className={`p-4 md:p-6 rounded-2xl bg-gradient-to-br ${tier.color} text-white`}>
              <div className="text-center">
                <span className="text-3xl md:text-4xl">{tier.icon}</span>
                <h2 className="text-xl md:text-2xl font-bold mt-2">{loyaltyPoints} Points</h2>
                <p className="text-xs md:text-sm text-white/80">{tier.name} Member</p>
              </div>
            </div>

            <div className="mt-4 md:mt-6 p-4 md:p-6 rounded-2xl bg-card border border-border">
              <h3 className="font-semibold mb-3 md:mb-4 text-sm md:text-base flex items-center gap-2">
                <Gift className="w-4 h-4" />
                How to Earn Points
              </h3>
              <div className="space-y-2 md:space-y-3">
                {[
                  { icon: <Coffee className="w-4 h-4 text-green-600" />, color: 'bg-green-100', title: 'Every Purchase', desc: '1 point per Rp 1,000 spent' },
                  { icon: <Calendar className="w-4 h-4 text-blue-600" />, color: 'bg-blue-100', title: 'Table Reservation', desc: '50 bonus points' },
                  { icon: <Star className="w-4 h-4 text-purple-600" />, color: 'bg-purple-100', title: 'Referral', desc: '200 points per friend' },
                ].map((item) => (
                  <div key={item.title} className="flex items-center gap-3 p-2 md:p-3 rounded-lg bg-secondary/50">
                    <div className={`p-1.5 md:p-2 rounded-lg ${item.color} shrink-0`}>
                      {item.icon}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 md:mt-6 p-4 md:p-6 rounded-2xl bg-card border border-border">
              <h3 className="font-semibold mb-3 md:mb-4 text-sm md:text-base">Redeem Points</h3>
              <AnimatePresence>
                {redeemSuccess && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="mb-3 p-3 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-sm flex items-center gap-2"
                  >
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    {redeemSuccess}
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="space-y-2 md:space-y-3">
                {[
                  { name: 'Free Espresso', points: 500 },
                  { name: 'Free Cappuccino', points: 800 },
                  { name: '10% Discount', points: 300 },
                ].map((item) => {
                  const canRedeem = loyaltyPoints >= item.points;
                  return (
                    <div key={item.name} className="flex items-center justify-between p-2 md:p-3 rounded-lg bg-secondary/50">
                      <div>
                        <p className="font-medium text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.points} points</p>
                      </div>
                      <button
                        onClick={() => {
                          if (canRedeem) {
                            const success = redeemLoyaltyPoints(item.points);
                            if (success) {
                              setRedeemSuccess(`Successfully redeemed ${item.name}!`);
                              setTimeout(() => setRedeemSuccess(null), 3000);
                            }
                          }
                        }}
                        disabled={!canRedeem}
                        className={`px-3 md:px-4 py-1.5 md:py-2 rounded-lg text-xs md:text-sm font-medium transition-colors ${
                          canRedeem
                            ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                            : 'bg-secondary text-muted-foreground cursor-not-allowed'
                        }`}
                      >
                        {canRedeem ? 'Redeem' : 'Not enough'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'tracking' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-md mx-auto"
          >
            <div className="p-4 md:p-6 rounded-2xl bg-card border border-border text-center">
              <Clock className="w-10 h-10 md:w-12 md:h-12 mx-auto mb-3 md:mb-4 text-muted-foreground" />
              <h2 className="text-lg md:text-xl font-bold mb-2">Order Tracking</h2>
              <p className="text-sm text-muted-foreground mb-4 md:mb-6">
                Enter your order number to track
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={trackOrderNum}
                  onChange={(e) => setTrackOrderNum(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleTrack()}
                  placeholder="e.g., ORD-001"
                  className="flex-1 px-3 md:px-4 py-2 bg-secondary rounded-lg border-0 outline-none text-sm"
                />
                <button
                  onClick={handleTrack}
                  disabled={!trackOrderNum.trim()}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors text-sm disabled:opacity-50"
                >
                  <Search className="w-4 h-4 inline" />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {trackSearched && (
                <motion.div
                  key={trackedOrder ? trackedOrder.id : 'not-found'}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-4 md:mt-6"
                >
                  {trackedOrder ? (
                    <div className="p-4 md:p-6 rounded-2xl bg-card border border-border">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-bold text-base md:text-lg">{trackedOrder.orderNumber}</h3>
                          <p className="text-xs text-muted-foreground">{formatDate(trackedOrder.createdAt)}</p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          trackedOrder.status === 'CANCELLED'
                            ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                            : 'bg-primary/10 text-primary'
                        }`}>
                          {trackedOrder.status}
                        </span>
                      </div>

                      <div className="mb-6">
                        {trackedOrder.status === 'CANCELLED' ? (
                          <div className="flex items-center gap-3 p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                            <XCircle className="w-6 h-6 text-red-500 shrink-0" />
                            <div>
                              <p className="text-sm font-medium text-red-700 dark:text-red-300">Order Cancelled</p>
                              <p className="text-xs text-red-500 dark:text-red-400">This order has been cancelled.</p>
                            </div>
                          </div>
                        ) : (
                          ORDER_STEPS.filter((s) => s.status !== 'CANCELLED').map((step, index) => {
                            const currentIdx = getStepIndex(trackedOrder.status);
                            const isCompleted = index <= currentIdx;
                            const isCurrent = index === currentIdx;
                            return (
                              <div key={step.status} className="flex items-start gap-3">
                                <div className="flex flex-col items-center">
                                  <div
                                    className={`w-7 h-7 md:w-8 md:h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                      isCompleted
                                        ? 'bg-green-500 text-white'
                                        : isCurrent
                                          ? 'bg-primary text-primary-foreground ring-2 ring-primary/30'
                                          : 'bg-secondary text-muted-foreground'
                                    }`}
                                  >
                                    {isCompleted && !isCurrent ? (
                                      <CheckCircle className="w-4 h-4" />
                                    ) : (
                                      <span className="text-xs font-medium">{index + 1}</span>
                                    )}
                                  </div>
                                  {index < ORDER_STEPS.length - 2 && (
                                    <div className={`w-0.5 h-6 ${
                                      index < currentIdx ? 'bg-green-500' : 'bg-secondary'
                                    }`} />
                                  )}
                                </div>
                                <div className="pt-0.5">
                                  <p className={`text-sm font-medium ${isCompleted ? '' : 'text-muted-foreground'}`}>
                                    {step.label}
                                  </p>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      <div className="border-t border-border pt-4">
                        <h4 className="font-semibold text-sm mb-2">Order Items</h4>
                        <div className="space-y-2">
                          {trackedOrder.items.map((item) => (
                            <div key={item.id} className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">
                                {item.product?.name || 'Unknown'} x{item.quantity}
                              </span>
                              <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center justify-between mt-3 pt-2 border-t border-border font-bold text-sm">
                          <span>Total</span>
                          <span className="text-primary">{formatCurrency(trackedOrder.totalAmount)}</span>
                        </div>
                      </div>

                      <button
                        onClick={clearTrackSearch}
                        className="w-full mt-4 py-2 bg-secondary hover:bg-secondary/80 transition-colors rounded-lg text-sm font-medium"
                      >
                        ← Back to Recent Orders
                      </button>
                    </div>
                  ) : (
                    <div className="p-4 md:p-6 rounded-2xl bg-card border border-border text-center">
                      <Search className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-50" />
                      <p className="font-medium text-muted-foreground">Order not found</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        No order matching &ldquo;{trackOrderNum}&rdquo;
                      </p>
                      <button
                        onClick={clearTrackSearch}
                        className="mt-3 px-4 py-2 bg-secondary hover:bg-secondary/80 transition-colors rounded-lg text-sm font-medium"
                      >
                        ← Back to Recent Orders
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {!trackSearched && (
              <div className="mt-4 md:mt-6 p-4 md:p-6 rounded-2xl bg-card border border-border">
                <h3 className="font-semibold mb-3 md:mb-4 text-sm md:text-base">Recent Orders</h3>
                {orders.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">No orders yet</p>
                ) : (
                  <div className="space-y-3">
                    {orders.slice(-3).reverse().map((order) => (
                      <button
                        key={order.id}
                        onClick={() => {
                          setTrackOrderNum(order.orderNumber);
                          setTrackedOrder(order);
                          setTrackSearched(true);
                        }}
                        className="w-full text-left p-3 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-sm">{order.orderNumber}</span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            order.status === 'COMPLETED'
                              ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300'
                              : order.status === 'CANCELLED'
                                ? 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300'
                                : 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300'
                          }`}>
                            {order.status}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          {order.items.length} item{order.items.length > 1 ? 's' : ''} — {formatCurrency(order.totalAmount)}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </div>

      {activeTab === 'menu' && (
        <>
          <AnimatePresence>
            {orderSuccess && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-sm"
              >
                <div className="p-4 rounded-xl bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700 shadow-lg flex items-center gap-3">
                  <CheckCircle className="w-6 h-6 text-green-600 shrink-0" />
                  <div>
                    <p className="font-bold text-sm text-green-700 dark:text-green-300">Order Sent!</p>
                    <p className="text-xs text-green-600 dark:text-green-400">{lastOrderNumber} — Kitchen will prepare soon.</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {cart.length > 0 && (
            <button
              onClick={() => setShowCartPanel(true)}
              className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-5 py-3 rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 active:bg-primary/80 transition-all"
            >
              <ShoppingCart className="w-5 h-5" />
              <span className="font-bold text-sm">{cart.length}</span>
              <span className="font-semibold text-sm">{formatCurrency(cartTotal)}</span>
            </button>
          )}

          <AnimatePresence>
            {showCartPanel && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
                onClick={() => setShowCartPanel(false)}
              >
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                  className="absolute bottom-0 left-0 right-0 h-[85dvh] bg-card rounded-t-2xl shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between p-4 border-b border-border">
                    <h2 className="font-bold text-base">Cart</h2>
                    <button
                      onClick={() => setShowCartPanel(false)}
                      className="p-2 rounded-lg hover:bg-secondary"
                    >
                      <XCircle className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="h-[calc(85dvh-3.5rem)]">
                    {renderCartPanel()}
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
                  className="w-full sm:max-w-md p-5 sm:p-6 bg-card sm:rounded-2xl rounded-t-2xl shadow-2xl border border-border max-h-[90dvh] overflow-y-auto"
                >
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg sm:text-xl font-bold">Payment</h2>
                    <button
                      onClick={() => setShowPayment(false)}
                      className="p-2 rounded-lg hover:bg-secondary"
                    >
                      <XCircle className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="mb-6">
                    <p className="text-sm text-muted-foreground">Total to Pay</p>
                    <p className="text-2xl sm:text-3xl font-black">{formatCurrency(paymentTotal)}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    {[
                      { method: 'QRIS' as const, icon: <QrCode className="w-5 h-5" />, label: 'QRIS' },
                      { method: 'CASH' as const, icon: <Banknote className="w-5 h-5" />, label: 'Cash' },
                      { method: 'CREDIT_CARD' as const, icon: <CreditCard className="w-5 h-5" />, label: 'Card' },
                      { method: 'E_WALLET' as const, icon: <Wallet className="w-5 h-5" />, label: 'E-Wallet' },
                    ].map(({ method, icon, label }) => (
                      <button
                        key={method}
                        onClick={() => setPaymentMethod(method)}
                        className={`flex items-center gap-2 p-3.5 rounded-xl border-2 transition-all ${
                          paymentMethod === method
                            ? 'border-primary bg-primary/5 shadow-sm'
                            : 'border-border hover:border-primary/50'
                        }`}
                      >
                        {icon}
                        <span className="font-medium text-sm">{label}</span>
                      </button>
                    ))}
                  </div>

                  {paymentMethod === 'QRIS' && (
                    <div className="mb-6 p-6 bg-white rounded-xl flex flex-col items-center">
                      <div className="w-40 h-40 sm:w-48 sm:h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                        <QrCode className="w-28 h-28 sm:w-32 sm:h-32 text-gray-800" />
                      </div>
                      <p className="mt-4 text-sm text-gray-600">Scan QR to pay</p>
                      <p className="font-bold text-gray-800">{formatCurrency(paymentTotal)}</p>
                    </div>
                  )}

                  <button
                    onClick={handleConfirmPayment}
                    className="w-full py-3 rounded-xl bg-green-500 text-white font-bold text-sm hover:bg-green-600 active:bg-green-700 transition-colors"
                  >
                    Pay {formatCurrency(paymentTotal)}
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
                      <p>{lastOrderSnapshot.date.toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
                      <p>{lastOrderSnapshot.date.toLocaleTimeString('id-ID')}</p>
                    </div>
                    <div className="space-y-1.5 sm:space-y-2 my-3 sm:my-4">
                      {lastOrderSnapshot.items.map((item, index) => (
                        <div key={index} className="flex justify-between text-xs sm:text-sm">
                          <span>{item.quantity}x {item.product.name}</span>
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
                        clearCart();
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
        </>
      )}
    </div>
  );
}
