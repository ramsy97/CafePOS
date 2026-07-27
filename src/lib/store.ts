'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Role,
  User,
  Product,
  CafeTable,
  Order,
  CartItem,
  Ingredient,
  Recipe,
  StockMovement,
  Category,
  Payment,
  Booking,
} from '@/types';
import {
  demoUsers,
  demoProducts,
  demoTables,
  demoOrders,
  demoIngredients,
  demoStockMovements,
  demoCategories,
  demoPayments,
} from './seed-data';

interface AppState {
  currentUser: User;
  activeRole: Role;
  setActiveRole: (role: Role) => void;
  setCurrentUser: (user: User) => void;

  users: User[];
  categories: Category[];
  products: Product[];
  ingredients: Ingredient[];
  recipes: Recipe[];
  tables: CafeTable[];
  orders: Order[];
  payments: Payment[];
  stockMovements: StockMovement[];
  bookings: Booking[];

  cart: CartItem[];
  selectedTableId: string | null;
  addToCart: (product: Product, notes?: string) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  setSelectedTable: (tableId: string | null) => void;
  createOrder: () => Order | null;

  updateOrderStatus: (orderId: string, status: Order['status']) => void;
  completePayment: (orderId: string, method: Payment['method']) => void;

  addProduct: (product: Omit<Product, 'id'> & { id?: string }) => void;
  toggleProductAvailability: (id: string) => void;
  updateProduct: (id: string, data: Partial<Product>) => void;

  updateTableStatus: (tableId: string, status: CafeTable['status']) => void;
  addStockMovement: (movement: Omit<StockMovement, 'id' | 'createdAt'>) => void;
  updateIngredientStock: (ingredientId: string, newStock: number) => void;
  addMovementAndUpdateStock: (ingredientId: string, newStock: number, movement: Omit<StockMovement, 'id' | 'createdAt'>) => void;

  addBooking: (booking: Omit<Booking, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateBookingStatus: (bookingId: string, status: string) => void;

  loyaltyPoints: number;
  addLoyaltyPoints: (points: number) => void;
  redeemLoyaltyPoints: (points: number) => boolean;

  getOrderById: (orderId: string) => Order | undefined;
  getOrdersByStatus: (status: Order['status']) => Order[];
  getTableOrders: (tableId: string) => Order[];
  getLowStockIngredients: () => Ingredient[];
  getProductRecipes: (productId: string) => Recipe[];
  getAnalytics: () => {
    todayRevenue: number;
    totalRevenue: number;
    totalTransactions: number;
    totalProfit: number;
    bestSellingItems: { name: string; count: number; revenue: number }[];
    peakHours: { hour: number; count: number }[];
    categoryBreakdown: { name: string; value: number }[];
    salesTrend: { date: string; revenue: number }[];
  };
}

const DATE_FIELDS = ['createdAt', 'updatedAt', 'date'] as const;

function reviveDates<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') {
    const isDateField = DATE_FIELDS.some(() => obj.includes('T') && /^\d{4}-\d{2}-\d{2}T/.test(obj));
    if (isDateField) return new Date(obj) as T;
    return obj;
  }
  if (Array.isArray(obj)) return obj.map(reviveDates) as T;
  if (typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      if (DATE_FIELDS.includes(key as (typeof DATE_FIELDS)[number]) && typeof value === 'string') {
        result[key] = new Date(value);
      } else {
        result[key] = reviveDates(value);
      }
    }
    return result as T;
  }
  return obj;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
  currentUser: demoUsers[0],
  activeRole: 'OWNER',
  setActiveRole: (role: Role) => {
    const user = demoUsers.find((u) => u.role === role) || demoUsers[0];
    set({ activeRole: role, currentUser: user });
  },
  setCurrentUser: (user: User) => set({ currentUser: user }),

  users: demoUsers,
  categories: demoCategories,
  products: demoProducts,
  ingredients: demoIngredients,
  recipes: demoProducts.flatMap((p) => p.recipes),
  tables: demoTables,
  orders: demoOrders.map((o) => ({
    ...o,
    items: o.items.map((item) => {
      const product = demoProducts.find((p) => p.id === item.productId);
      return { ...item, product };
    }),
  })),
  payments: demoPayments,
  stockMovements: demoStockMovements,
  bookings: [],

  cart: [],
  selectedTableId: null,

  addToCart: (product: Product, notes: string = '') =>
    set((state) => {
      const existing = state.cart.find((item) => item.product.id === product.id);
      if (existing) {
        return {
          cart: state.cart.map((item) =>
            item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          ),
        };
      }
      return { cart: [...state.cart, { product, quantity: 1, notes }] };
    }),

  removeFromCart: (productId: string) =>
    set((state) => ({
      cart: state.cart.filter((item) => item.product.id !== productId),
    })),

  updateCartQuantity: (productId: string, quantity: number) =>
    set((state) => {
      if (quantity <= 0) {
        return { cart: state.cart.filter((item) => item.product.id !== productId) };
      }
      return {
        cart: state.cart.map((item) =>
          item.product.id === productId ? { ...item, quantity } : item
        ),
      };
    }),

  clearCart: () => set({ cart: [] }),

  setSelectedTable: (tableId: string | null) => set({ selectedTableId: tableId }),

  createOrder: () => {
    const state = get();
    if (state.cart.length === 0) return null;

    const orderNumber = `ORD-${String(state.orders.length + 1).padStart(3, '0')}`;
    const orderId = `ord-${Date.now()}`;
    const newOrder: Order = {
      id: orderId,
      orderNumber,
      tableId: state.selectedTableId || undefined,
      status: 'PENDING',
      items: state.cart.map((item, idx) => ({
        id: `oi-${orderId}-${idx}`,
        orderId,
        productId: item.product.id,
        product: item.product,
        quantity: item.quantity,
        price: item.product.price,
        notes: item.notes,
      })),
      totalAmount: state.cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let updatedTables = state.tables;
    if (state.selectedTableId) {
      const tableExists = state.tables.some((t) => t.id === state.selectedTableId);
      if (tableExists) {
        updatedTables = state.tables.map((t) =>
          t.id === state.selectedTableId ? { ...t, status: 'OCCUPIED' as const } : t
        );
      }
    }

    set({
      orders: [...state.orders, newOrder],
      cart: [],
      selectedTableId: null,
      tables: updatedTables,
    });

    return newOrder;
  },

  updateOrderStatus: (orderId: string, status: Order['status']) =>
    set((state) => {
      const updatedOrders = state.orders.map((o) =>
        o.id === orderId ? { ...o, status, updatedAt: new Date() } : o
      );
      const updates: Partial<AppState> = { orders: updatedOrders };

      if (status === 'CANCELLED') {
        const order = state.orders.find((o) => o.id === orderId);
        if (order?.tableId) {
          const hasOtherActiveOrders = state.orders.some(
            (o) => o.id !== orderId && o.tableId === order.tableId && !['COMPLETED', 'CANCELLED'].includes(o.status)
          );
          if (!hasOtherActiveOrders) {
            updates.tables = state.tables.map((t) =>
              t.id === order.tableId ? { ...t, status: 'AVAILABLE' as const } : t
            );
          }
        }
      }

      return updates;
    }),

  completePayment: (orderId: string, method: Payment['method']) => {
    const state = get();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;

    const newPayment: Payment = {
      id: `pay-${Date.now()}`,
      orderId,
      amount: order.totalAmount,
      method,
      status: 'COMPLETED',
      reference: `${method}-${Date.now()}`,
      createdAt: new Date(),
    };

    const updatedIngredients = [...state.ingredients];
    const stockMovementsToAdd: StockMovement[] = [];

    let movementCounter = 0;
    order.items.forEach((item) => {
      const productRecipes = state.recipes.filter((r) => r.productId === item.productId);
      productRecipes.forEach((recipe) => {
        const ingredientIndex = updatedIngredients.findIndex((i) => i.id === recipe.ingredientId);
        if (ingredientIndex >= 0) {
          const deduction = recipe.quantity * item.quantity;
          const oldStock = updatedIngredients[ingredientIndex].stock;
          updatedIngredients[ingredientIndex] = {
            ...updatedIngredients[ingredientIndex],
            stock: Math.max(0, oldStock - deduction),
          };
          stockMovementsToAdd.push({
            id: `sm-${Date.now()}-${movementCounter++}`,
            ingredientId: recipe.ingredientId,
            type: 'PRODUCTION',
            quantity: -deduction,
            notes: `Used in ${item.quantity}x ${item.product?.name || 'product'}`,
            createdAt: new Date(),
          });
        }
      });
    });

    const updatedTables = order.tableId
      ? state.tables.map((t) =>
          t.id === order.tableId ? { ...t, status: 'AVAILABLE' as const } : t
        )
      : state.tables;

    set({
      orders: state.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'COMPLETED' as const, updatedAt: new Date() } : o
      ),
      payments: [...state.payments, newPayment],
      ingredients: updatedIngredients,
      stockMovements: [...state.stockMovements, ...stockMovementsToAdd],
      tables: updatedTables,
    });
  },

  addProduct: (product) =>
    set((state) => {
      const newProduct: Product = {
        id: product.id || `prod-${Date.now()}`,
        name: product.name,
        description: product.description,
        price: product.price,
        image: product.image,
        categoryId: product.categoryId,
        isAvailable: product.isAvailable ?? true,
      };
      return { products: [...state.products, newProduct] };
    }),

  toggleProductAvailability: (id) =>
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, isAvailable: !p.isAvailable } : p
      ),
    })),

  updateProduct: (id, data) =>
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, ...data } : p
      ),
    })),

  updateTableStatus: (tableId: string, status: CafeTable['status']) =>
    set((state) => ({
      tables: state.tables.map((t) =>
        t.id === tableId ? { ...t, status } : t
      ),
    })),

  addStockMovement: (movement) =>
    set((state) => ({
      stockMovements: [
        ...state.stockMovements,
        {
          ...movement,
          id: `sm-${Date.now()}-${state.stockMovements.length}`,
          createdAt: new Date(),
        },
      ],
    })),

  updateIngredientStock: (ingredientId: string, newStock: number) =>
    set((state) => ({
      ingredients: state.ingredients.map((i) =>
        i.id === ingredientId ? { ...i, stock: Math.max(0, newStock) } : i
      ),
    })),

  addMovementAndUpdateStock: (ingredientId, newStock, movement) =>
    set((state) => ({
      ingredients: state.ingredients.map((i) =>
        i.id === ingredientId ? { ...i, stock: Math.max(0, newStock) } : i
      ),
      stockMovements: [
        ...state.stockMovements,
        {
          ...movement,
          id: `sm-${Date.now()}-${state.stockMovements.length}`,
          createdAt: new Date(),
        },
      ],
    })),

  addBooking: (booking) =>
    set((state) => {
      const newBooking: Booking = {
        ...booking,
        id: `bk-${Date.now()}`,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const updatedTables = booking.tableId
        ? state.tables.map((t) =>
            t.id === booking.tableId ? { ...t, status: 'RESERVED' as const } : t
          )
        : state.tables;
      return {
        bookings: [...state.bookings, newBooking],
        tables: updatedTables,
      };
    }),

  updateBookingStatus: (bookingId: string, status: string) =>
    set((state) => ({
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, status, updatedAt: new Date() } : b
      ),
    })),

  loyaltyPoints: 0,
  addLoyaltyPoints: (points: number) =>
    set((state) => ({ loyaltyPoints: state.loyaltyPoints + points })),
  redeemLoyaltyPoints: (points: number) => {
    const state = get();
    if (state.loyaltyPoints >= points) {
      set({ loyaltyPoints: state.loyaltyPoints - points });
      return true;
    }
    return false;
  },

  getOrderById: (orderId: string) => get().orders.find((o) => o.id === orderId),

  getOrdersByStatus: (status: Order['status']) => get().orders.filter((o) => o.status === status),

  getTableOrders: (tableId: string) => get().orders.filter((o) => o.tableId === tableId),

  getLowStockIngredients: () =>
    get().ingredients.filter((i) => i.stock <= i.minimumStock),

  getProductRecipes: (productId: string) =>
    get().recipes.filter((r) => r.productId === productId),

  getAnalytics: () => {
    const state = get();
    const completedPayments = state.payments.filter((p) => p.status === 'COMPLETED');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayPayments = completedPayments.filter((p) => {
      const payDate = new Date(p.createdAt);
      payDate.setHours(0, 0, 0, 0);
      return payDate.getTime() === today.getTime();
    });

    const todayRevenue = todayPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);

    const activeOrders = state.orders.filter((o) => o.status !== 'CANCELLED');

    const productSales: Record<string, { name: string; count: number; revenue: number }> = {};
    activeOrders.forEach((order) => {
      order.items.forEach((item) => {
        const productName = item.product?.name || 'Unknown';
        if (!productSales[item.productId]) {
          productSales[item.productId] = { name: productName, count: 0, revenue: 0 };
        }
        productSales[item.productId].count += item.quantity;
        productSales[item.productId].revenue += item.price * item.quantity;
      });
    });

    const bestSellingItems = Object.values(productSales)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const hourCounts: Record<number, number> = {};
    for (let h = 8; h <= 19; h++) hourCounts[h] = 0;
    activeOrders.forEach((order) => {
      const hour = new Date(order.createdAt).getHours();
      if (hourCounts[hour] !== undefined) hourCounts[hour]++;
    });
    const peakHours = Object.entries(hourCounts).map(([hour, count]) => ({
      hour: Number(hour),
      count,
    }));

    const catSales: Record<string, number> = {};
    activeOrders.forEach((order) => {
      order.items.forEach((item) => {
        const product = state.products.find((p) => p.id === item.productId);
        if (product) {
          const cat = state.categories.find((c) => c.id === product.categoryId);
          const catName = cat?.name || 'Other';
          catSales[catName] = (catSales[catName] || 0) + item.quantity;
        }
      });
    });
    const totalCatSales = Object.values(catSales).reduce((a, b) => a + b, 0) || 1;
    const categoryBreakdown = Object.entries(catSales).map(([name, value]) => ({
      name,
      value: Math.round((value / totalCatSales) * 100),
    }));

    let totalIngredientCost = 0;
    activeOrders.forEach((order) => {
      order.items.forEach((item) => {
        const productRecipes = state.recipes.filter((r) => r.productId === item.productId);
        productRecipes.forEach((recipe) => {
          const ingredient = state.ingredients.find((i) => i.id === recipe.ingredientId);
          if (ingredient) {
            totalIngredientCost += recipe.quantity * item.quantity * ingredient.costPerUnit;
          }
        });
      });
    });
    const totalProfit = totalRevenue - totalIngredientCost;

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const salesTrend: { date: string; revenue: number }[] = [];
    for (let d = 6; d >= 0; d--) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      const dayRevenue = completedPayments
        .filter((p) => {
          const pd = new Date(p.createdAt);
          return pd >= date && pd < nextDate;
        })
        .reduce((sum, p) => sum + p.amount, 0);
      salesTrend.push({ date: dayNames[date.getDay()], revenue: dayRevenue });
    }

    return {
      todayRevenue,
      totalRevenue,
      totalTransactions: completedPayments.length,
      totalProfit,
      bestSellingItems: bestSellingItems.length > 0 ? bestSellingItems : [
        { name: 'Cappuccino', count: 45, revenue: 1440000 },
        { name: 'Espresso', count: 38, revenue: 950000 },
        { name: 'Matcha Latte', count: 28, revenue: 1176000 },
      ],
      peakHours,
      categoryBreakdown: categoryBreakdown.length > 0 ? categoryBreakdown : [
        { name: 'Coffee', value: 45 },
        { name: 'Non-Coffee', value: 20 },
        { name: 'Food', value: 15 },
        { name: 'Pastry', value: 12 },
        { name: 'Dessert', value: 8 },
      ],
      salesTrend,
    };
  },
}),
    {
      name: 'cafepos-storage',
      partialize: (state) => ({
        currentUser: state.currentUser,
        activeRole: state.activeRole,
        users: state.users,
        categories: state.categories,
        products: state.products,
        ingredients: state.ingredients,
        recipes: state.recipes,
        tables: state.tables,
        orders: state.orders,
        payments: state.payments,
        stockMovements: state.stockMovements,
        bookings: state.bookings,
        cart: state.cart,
        selectedTableId: state.selectedTableId,
        loyaltyPoints: state.loyaltyPoints,
      }),
      version: 1,
      merge: (persisted, current) => {
        const data = persisted as Partial<AppState>;
        const merged = { ...current, ...data };
        const orders = reviveDates(merged.orders ?? []);
        const payments = reviveDates(merged.payments ?? []);
        const rawStockMovements = reviveDates(merged.stockMovements ?? []);
        const seen = new Set<string>();
        const stockMovements = rawStockMovements.map((m, i) =>
          seen.has(m.id) ? { ...m, id: `sm-${Date.now()}-${i}` } : (seen.add(m.id), m)
        );
        const bookings = reviveDates(merged.bookings ?? []);
        const products = (merged.products ?? []).map((p) => {
          const demo = demoProducts.find((d) => d.id === p.id);
          return demo?.image ? { ...p, image: demo.image } : p;
        });
        return { ...merged, orders, payments, stockMovements, bookings, products };
      },
    }
  )
);
