import type {
  User,
  Category,
  Product,
  Ingredient,
  Recipe,
  CafeTable,
  Order,
  Payment,
  StockMovement,
  ProductWithRecipes,
} from '@/types';

export const demoUsers: User[] = [
  { id: '1', name: 'Admin Owner', email: 'owner@cafe.com', role: 'OWNER', isActive: true },
  { id: '2', name: 'Sarah Kasir', email: 'kasir@cafe.com', role: 'CASHIER', isActive: true },
  { id: '3', name: 'Budi Waiter', email: 'waiter@cafe.com', role: 'WAITER', isActive: true },
  { id: '4', name: 'Chef Rina', email: 'kitchen@cafe.com', role: 'KITCHEN', isActive: true },
  { id: '5', name: 'Dedi Inventory', email: 'inventory@cafe.com', role: 'INVENTORY', isActive: true },
  { id: '6', name: 'Guest User', email: 'customer@cafe.com', role: 'CUSTOMER', isActive: true },
];

export const demoCategories: Category[] = [
  { id: 'cat-1', name: 'Coffee', icon: '☕' },
  { id: 'cat-2', name: 'Non-Coffee', icon: '🍵' },
  { id: 'cat-3', name: 'Food', icon: '🍽️' },
  { id: 'cat-4', name: 'Pastry', icon: '🥐' },
  { id: 'cat-5', name: 'Dessert', icon: '🍰' },
];

export const demoIngredients: Ingredient[] = [
  { id: 'ing-1', name: 'Coffee Beans', unit: 'g', stock: 5000, minimumStock: 1000, costPerUnit: 0.05 },
  { id: 'ing-2', name: 'Fresh Milk', unit: 'ml', stock: 10000, minimumStock: 2000, costPerUnit: 0.003 },
  { id: 'ing-3', name: 'Sugar', unit: 'g', stock: 3000, minimumStock: 500, costPerUnit: 0.002 },
  { id: 'ing-4', name: 'Espresso Cups', unit: 'pcs', stock: 200, minimumStock: 50, costPerUnit: 0.5 },
  { id: 'ing-5', name: 'Flour', unit: 'g', stock: 5000, minimumStock: 1000, costPerUnit: 0.002 },
  { id: 'ing-6', name: 'Butter', unit: 'g', stock: 2000, minimumStock: 500, costPerUnit: 0.01 },
  { id: 'ing-7', name: 'Matcha Powder', unit: 'g', stock: 500, minimumStock: 100, costPerUnit: 0.1 },
  { id: 'ing-8', name: 'Caramel Syrup', unit: 'ml', stock: 1500, minimumStock: 300, costPerUnit: 0.008 },
  { id: 'ing-9', name: 'Avocado', unit: 'pcs', stock: 30, minimumStock: 10, costPerUnit: 0.8 },
  { id: 'ing-10', name: 'Bread Slices', unit: 'pcs', stock: 100, minimumStock: 20, costPerUnit: 0.2 },
];

export const demoProducts: ProductWithRecipes[] = [
  {
    id: 'prod-1',
    name: 'Espresso',
    description: 'Rich and bold single shot espresso',
    price: 25000,
    image: 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=400&h=400&fit=crop',
    categoryId: 'cat-1',
    isAvailable: true,
    recipes: [
      { id: 'rec-1', productId: 'prod-1', ingredientId: 'ing-1', quantity: 18 },
      { id: 'rec-2', productId: 'prod-1', ingredientId: 'ing-4', quantity: 1 },
    ],
  },
  {
    id: 'prod-2',
    name: 'Cappuccino',
    description: 'Classic espresso with steamed milk foam',
    price: 32000,
    image: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=400&h=400&fit=crop',
    categoryId: 'cat-1',
    isAvailable: true,
    recipes: [
      { id: 'rec-3', productId: 'prod-2', ingredientId: 'ing-1', quantity: 18 },
      { id: 'rec-4', productId: 'prod-2', ingredientId: 'ing-2', quantity: 150 },
      { id: 'rec-5', productId: 'prod-2', ingredientId: 'ing-3', quantity: 5 },
    ],
  },
  {
    id: 'prod-3',
    name: 'Caramel Latte',
    description: 'Smooth latte with caramel drizzle',
    price: 38000,
    image: 'https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?w=400&h=400&fit=crop',
    categoryId: 'cat-1',
    isAvailable: true,
    recipes: [
      { id: 'rec-6', productId: 'prod-3', ingredientId: 'ing-1', quantity: 18 },
      { id: 'rec-7', productId: 'prod-3', ingredientId: 'ing-2', quantity: 200 },
      { id: 'rec-8', productId: 'prod-3', ingredientId: 'ing-8', quantity: 30 },
    ],
  },
  {
    id: 'prod-4',
    name: 'Matcha Latte',
    description: 'Premium Japanese matcha with milk',
    price: 42000,
    image: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?w=400&h=400&fit=crop',
    categoryId: 'cat-2',
    isAvailable: true,
    recipes: [
      { id: 'rec-9', productId: 'prod-4', ingredientId: 'ing-7', quantity: 8 },
      { id: 'rec-10', productId: 'prod-4', ingredientId: 'ing-2', quantity: 200 },
      { id: 'rec-11', productId: 'prod-4', ingredientId: 'ing-3', quantity: 10 },
    ],
  },
  {
    id: 'prod-5',
    name: 'Avocado Toast',
    description: 'Sourdough toast with fresh avocado',
    price: 55000,
    image: 'https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?w=400&h=400&fit=crop',
    categoryId: 'cat-3',
    isAvailable: true,
    recipes: [
      { id: 'rec-12', productId: 'prod-5', ingredientId: 'ing-9', quantity: 1 },
      { id: 'rec-13', productId: 'prod-5', ingredientId: 'ing-10', quantity: 2 },
    ],
  },
  {
    id: 'prod-6',
    name: 'Club Sandwich',
    description: 'Triple-decker with chicken and veggies',
    price: 65000,
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&h=400&fit=crop',
    categoryId: 'cat-3',
    isAvailable: true,
    recipes: [
      { id: 'rec-14', productId: 'prod-6', ingredientId: 'ing-10', quantity: 3 },
    ],
  },
  {
    id: 'prod-7',
    name: 'Butter Croissant',
    description: 'Flaky French-style butter croissant',
    price: 28000,
    image: 'https://images.unsplash.com/photo-1623334044303-241021148842?w=400&h=400&fit=crop',
    categoryId: 'cat-4',
    isAvailable: true,
    recipes: [
      { id: 'rec-15', productId: 'prod-7', ingredientId: 'ing-5', quantity: 80 },
      { id: 'rec-16', productId: 'prod-7', ingredientId: 'ing-6', quantity: 40 },
    ],
  },
  {
    id: 'prod-8',
    name: 'Red Velvet Cake',
    description: 'Cream cheese frosted red velvet slice',
    price: 48000,
    image: 'https://images.unsplash.com/photo-1586788680434-30d324b2d46f?w=400&h=400&fit=crop',
    categoryId: 'cat-5',
    isAvailable: true,
    recipes: [
      { id: 'rec-17', productId: 'prod-8', ingredientId: 'ing-5', quantity: 120 },
      { id: 'rec-18', productId: 'prod-8', ingredientId: 'ing-6', quantity: 30 },
    ],
  },
  {
    id: 'prod-9',
    name: 'Americano',
    description: 'Espresso diluted with hot water',
    price: 22000,
    image: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&h=400&fit=crop',
    categoryId: 'cat-1',
    isAvailable: true,
    recipes: [
      { id: 'rec-19', productId: 'prod-9', ingredientId: 'ing-1', quantity: 18 },
      { id: 'rec-20', productId: 'prod-9', ingredientId: 'ing-4', quantity: 1 },
    ],
  },
  {
    id: 'prod-10',
    name: 'Fresh Orange Juice',
    description: 'Freshly squeezed orange juice',
    price: 35000,
    image: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400&h=400&fit=crop',
    categoryId: 'cat-2',
    isAvailable: true,
    recipes: [],
  },
];

export const demoTables: CafeTable[] = [
  { id: 'tbl-1', number: 1, name: 'Window Seat 1', status: 'AVAILABLE', seats: 2 },
  { id: 'tbl-2', number: 2, name: 'Window Seat 2', status: 'AVAILABLE', seats: 2 },
  { id: 'tbl-3', number: 3, name: 'Corner Booth', status: 'OCCUPIED', seats: 6 },
  { id: 'tbl-4', number: 4, name: 'Center Table', status: 'AVAILABLE', seats: 4 },
  { id: 'tbl-5', number: 5, name: 'Near Kitchen', status: 'WAITING_PAYMENT', seats: 4 },
  { id: 'tbl-6', number: 6, name: 'VIP Room', status: 'RESERVED', seats: 8 },
  { id: 'tbl-7', number: 7, name: 'Outdoor 1', status: 'AVAILABLE', seats: 4 },
  { id: 'tbl-8', number: 8, name: 'Outdoor 2', status: 'CLEANING', seats: 4 },
  { id: 'tbl-9', number: 9, name: 'Bar Seat 1', status: 'AVAILABLE', seats: 1 },
  { id: 'tbl-10', number: 10, name: 'Bar Seat 2', status: 'AVAILABLE', seats: 1 },
];

export const demoOrders: Order[] = [];

export const demoPayments: Payment[] = [];

export const demoStockMovements: StockMovement[] = [
  {
    id: 'sm-1',
    ingredientId: 'ing-1',
    type: 'IN',
    quantity: 5000,
    notes: 'Initial stock',
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
  },
  {
    id: 'sm-2',
    ingredientId: 'ing-1',
    type: 'PRODUCTION',
    quantity: -500,
    notes: 'Used in 25+ coffees',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
  },
  {
    id: 'sm-3',
    ingredientId: 'ing-2',
    type: 'IN',
    quantity: 10000,
    notes: 'Weekly milk delivery',
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
  },
];

export function getAnalytics() {
  const totalRevenue = demoOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const completedPayments = demoPayments.filter((p) => p.status === 'COMPLETED');
  const revenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);

  return {
    todayRevenue: revenue,
    totalTransactions: completedPayments.length,
    totalProfit: revenue * 0.65,
    bestSellingItems: [
      { name: 'Cappuccino', count: 45, revenue: 1440000 },
      { name: 'Espresso', count: 38, revenue: 950000 },
      { name: 'Matcha Latte', count: 28, revenue: 1176000 },
      { name: 'Caramel Latte', count: 25, revenue: 950000 },
      { name: 'Avocado Toast', count: 20, revenue: 1100000 },
    ],
    peakHours: [
      { hour: 8, count: 15 },
      { hour: 9, count: 25 },
      { hour: 10, count: 30 },
      { hour: 11, count: 20 },
      { hour: 12, count: 35 },
      { hour: 13, count: 28 },
      { hour: 14, count: 22 },
      { hour: 15, count: 18 },
      { hour: 16, count: 25 },
      { hour: 17, count: 30 },
      { hour: 18, count: 20 },
    ],
    categoryBreakdown: [
      { name: 'Coffee', value: 45 },
      { name: 'Non-Coffee', value: 20 },
      { name: 'Food', value: 15 },
      { name: 'Pastry', value: 12 },
      { name: 'Dessert', value: 8 },
    ],
    salesTrend: [
      { date: 'Mon', revenue: 2500000 },
      { date: 'Tue', revenue: 2800000 },
      { date: 'Wed', revenue: 2200000 },
      { date: 'Thu', revenue: 3100000 },
      { date: 'Fri', revenue: 3500000 },
      { date: 'Sat', revenue: 4200000 },
      { date: 'Sun', revenue: 3800000 },
    ],
  };
}
