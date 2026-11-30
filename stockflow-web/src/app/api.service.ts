import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AppUser, Category, CreateOrderRequest, CreateProductRequest, CreatePurchaseOrderRequest,
  DashboardSummary, Order, Product, PurchaseOrder, RegisterRequest, StockMovement, Supplier,
  SupplierRequest, UpdateProductRequest
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private baseUrl = 'http://localhost:8080/api';

  // Products
  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.baseUrl}/products`);
  }

  createProduct(request: CreateProductRequest): Observable<Product> {
    return this.http.post<Product>(`${this.baseUrl}/products`, request);
  }

  updateProduct(id: number, request: UpdateProductRequest): Observable<Product> {
    return this.http.put<Product>(`${this.baseUrl}/products/${id}`, request);
  }

  restock(id: number, amount: number): Observable<Product> {
    return this.http.post<Product>(`${this.baseUrl}/products/${id}/restock`, { amount });
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/products/${id}`);
  }

  // Categories
  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.baseUrl}/categories`);
  }

  createCategory(name: string): Observable<Category> {
    return this.http.post<Category>(`${this.baseUrl}/categories`, { name });
  }

  updateCategory(id: number, name: string): Observable<Category> {
    return this.http.put<Category>(
      `${this.baseUrl}/categories/${id}`,
      { name }
    );
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/categories/${id}`
    );
  }

  // Orders
  getOrders(): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.baseUrl}/orders`);
  }

  createOrder(request: CreateOrderRequest): Observable<Order> {
    return this.http.post<Order>(`${this.baseUrl}/orders`, request);
  }

  cancelOrder(id: number): Observable<Order> {
    return this.http.post<Order>(`${this.baseUrl}/orders/${id}/cancel`, {});
  }

// Stock history with filters
getMovements(
  productId?: number | null,
  type?: string | null,
  fromDate?: string | null,
  toDate?: string | null,
  take: number = 500
): Observable<StockMovement[]> {

  let params = new HttpParams().set('take', take);

  if (productId != null) {
    params = params.set('productId', productId);
  }

  if (type) {
    params = params.set('type', type);
  }

  if (fromDate) {
    params = params.set('fromDate', fromDate);
  }

  if (toDate) {
    params = params.set('toDate', toDate);
  }

  return this.http.get<StockMovement[]>(
    `${this.baseUrl}/stockmovements`,
    { params }
  );
}

  // Suppliers
  getSuppliers(): Observable<Supplier[]> {
    return this.http.get<Supplier[]>(`${this.baseUrl}/suppliers`);
  }

  createSupplier(request: SupplierRequest): Observable<Supplier> {
    return this.http.post<Supplier>(`${this.baseUrl}/suppliers`, request);
  }

  updateSupplier(id: number, request: SupplierRequest): Observable<Supplier> {
    return this.http.put<Supplier>(`${this.baseUrl}/suppliers/${id}`, request);
  }

  deleteSupplier(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/suppliers/${id}`);
  }

  // Purchase orders
  getPurchaseOrders(): Observable<PurchaseOrder[]> {
    return this.http.get<PurchaseOrder[]>(`${this.baseUrl}/purchaseorders`);
  }
  
  getPurchaseOrdersBySupplier(supplierId: number): Observable<PurchaseOrder[]> {
  return this.http.get<PurchaseOrder[]>(
    `${this.baseUrl}/purchaseorders/supplier/${supplierId}`
  );
}
  createPurchaseOrder(request: CreatePurchaseOrderRequest): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.baseUrl}/purchaseorders`, request);
  }

receivePurchaseOrder(
  id: number,
  items: { purchaseOrderItemId: number; quantity: number }[]
): Observable<PurchaseOrder> {
  return this.http.post<PurchaseOrder>(
    `${this.baseUrl}/purchaseorders/${id}/receive`,
    { items }
  );
}

  cancelPurchaseOrder(id: number): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.baseUrl}/purchaseorders/${id}/cancel`, {});
  }

  // Dashboard and reports
  getLowStock(): Observable<Product[]> {
    return this.http.get<Product[]>(`${this.baseUrl}/products/low-stock`);
  }

  getDashboard(days: number): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.baseUrl}/dashboard/summary?days=${days}`);
  }

  downloadReport(name: 'products' | 'orders' | 'stock-movements'): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/reports/${name}.csv`, { responseType: 'blob' });
  }

  // Users
  getUsers(): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(`${this.baseUrl}/auth/users`);
  }

  registerUser(request: RegisterRequest): Observable<AppUser> {
    return this.http.post<AppUser>(`${this.baseUrl}/auth/register`, request);
  }
  // AI Assistant
askAssistant(
  question: string,
  history: { role: 'user' | 'assistant'; content: string }[] = []
): Observable<{ answer: string }> {
  return this.http.post<{ answer: string }>(
    `${this.baseUrl}/Assistant/ask`,
    { question, history }
  );
}
}