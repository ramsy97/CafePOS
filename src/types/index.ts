export type Role = 'OWNER' | 'CASHIER' | 'WAITER' | 'KITCHEN' | 'INVENTORY' | 'CUSTOMER';

export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'WAITING_PAYMENT' | 'RESERVED' | 'CLEANING';

export type OrderStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'SERVED' | 'COMPLETED' | 'CANCELLED';

export type PaymentMethod = 'CASH' | 'QRIS' | 'CREDIT_CARD' | 'DEBIT_CARD' | 'E_WALLET';

export type PaymentStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

export type StockMovementType = 'IN' | 'OUT' | 'WASTE' | 'PRODUCTION';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  isActive: boolean;
}

export interface Category {
  id: string;
  name: string;
  icon?: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  categoryId: string;
  category?: Category;
  isAvailable: boolean;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  stock: number;
  minimumStock: number;
  costPerUnit: number;
}

export interface Recipe {
  id: string;
  productId: string;
  ingredientId: string;
  quantity: number;
}

export interface RecipeWithIngredient extends Recipe {
  ingredient: Ingredient;
}

export interface ProductWithRecipes extends Product {
  recipes: Recipe[];
}

export interface CafeTable {
  id: string;
  number: number;
  name?: string;
  status: TableStatus;
  seats: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  tableId?: string;
  table?: CafeTable;
  status: OrderStatus;
  notes?: string;
  items: OrderItem[];
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  product?: Product;
  quantity: number;
  price: number;
  notes?: string;
}

export interface Payment {
  id: string;
  orderId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  reference?: string;
  createdAt: Date;
}

export interface StockMovement {
  id: string;
  ingredientId: string;
  ingredient?: Ingredient;
  type: StockMovementType;
  quantity: number;
  notes?: string;
  createdAt: Date;
}

export interface Booking {
  id: string;
  tableId?: string;
  table?: CafeTable;
  name: string;
  phone?: string;
  date: Date;
  time: string;
  guests: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartItem {
  product: Product;
  quantity: number;
  notes: string;
}

export interface Analytics {
  todayRevenue: number;
  totalTransactions: number;
  totalProfit: number;
  bestSellingItems: { name: string; count: number; revenue: number }[];
  peakHours: { hour: number; count: number }[];
  categoryBreakdown: { name: string; value: number }[];
  salesTrend: { date: string; revenue: number }[];
}

export interface NavigationItem {
  label: string;
  href: string;
  icon: string;
  roles: Role[];
}
