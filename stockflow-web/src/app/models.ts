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