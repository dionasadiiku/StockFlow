// Same shape as ProductDto in the C# API
export interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  minStockLevel: number;
  isLowStock: boolean;
  categoryId: number;
  categoryName: string | null;
}

// Same shape as CategoryDto
export interface Category {
  id: number;
  name: string;
}

// Same shape as CreateProductRequest in the C# API
export interface CreateProductRequest {
  name: string;
  sku: string;
  price: number;
  quantity: number;
  minStockLevel: number;
  categoryId: number;
}
export interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

// Same shape as OrderDto in the C# API
export interface Order {
  id: number;
  customerName: string;
  createdAt: string;
  total: number;
  status: string;
  items: OrderItem[];
}

// Same shape as CreateOrderRequest in the C# API
export interface CreateOrderRequest {
  customerName: string;
  items: { productId: number; quantity: number }[];
}
export interface LoginRequest {
  email: string;
  password: string;
}

// Same shape as AuthResponse in the C# API
export interface AuthResponse {
  token: string;
  expiresAt: string;
  email: string;
  fullName: string;
  roles: string[];
}
// Same shape as UpdateProductRequest in the C# API (no quantity: stock changes only through orders and restock)
export interface UpdateProductRequest {
  name: string;
  sku: string;
  price: number;
  minStockLevel: number;
  categoryId: number;
}

// Same shape as UserDto in the C# API
export interface AppUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  role: string;
}
// Same shape as StockMovementDto in the C# API
export interface StockMovement {
  id: number;
  productId: number;
  productName: string;
  type: string;
  change: number;
  quantityAfter: number;
  note: string | null;
  userEmail: string;
  createdAt: string;
  orderId: number | null;
}
export interface Supplier {
  id: number;
  name: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
}

export interface SupplierRequest {
  name: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
}

export interface PurchaseOrderItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  unitCost: number;
  lineTotal: number;
}
// Same shape as PurchaseOrderDto in the C# API
export interface PurchaseOrder {
  id: number;
  supplierId: number;
  supplierName: string;
  createdAt: string;
  receivedAt: string | null;
  total: number;
  status: string;
  items: PurchaseOrderItem[];
}

export interface CreatePurchaseOrderRequest {
  supplierId: number;
  items: { productId: number; quantity: number; unitCost: number }[];
}
// Same shape as DashboardDto in the C# API
export interface DailySales {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopProduct {
  productId: number;
  productName: string;
  unitsSold: number;
  revenue: number;
}

export interface DashboardSummary {
  days: number;
  totalProducts: number;
  totalUnits: number;
  stockValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  ordersInPeriod: number;
  revenueInPeriod: number;
  cancelledInPeriod: number;
  openPurchaseOrders: number;
  salesByDay: DailySales[];
  topProducts: TopProduct[];
}