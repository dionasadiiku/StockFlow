import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  AppUser, Category, CreateOrderRequest, CreateProductRequest, CreatePurchaseOrderRequest,
  DashboardSummary, Order, Product, PurchaseOrder, RegisterRequest, StockMovement, Supplier,
  SupplierRequest, UpdateProductRequest
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private baseUrl = 'https://localhost:7114/api';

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

  // Stock history
  getMovements(productId?: number | null): Observable<StockMovement[]> {
    const query = productId ? `?productId=${productId}` : '';
    return this.http.get<StockMovement[]>(`${this.baseUrl}/stockmovements${query}`);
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

  createPurchaseOrder(request: CreatePurchaseOrderRequest): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.baseUrl}/purchaseorders`, request);
  }

  receivePurchaseOrder(id: number): Observable<PurchaseOrder> {
    return this.http.post<PurchaseOrder>(`${this.baseUrl}/purchaseorders/${id}/receive`, {});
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
  
    // Low-stock email alerts
  runLowStockCheck(): Observable<{ productsReported: number }> {
    return this.http.post<{ productsReported: number }>(`${this.baseUrl}/notifications/low-stock/run`, {});
  }
  // Users
  getUsers(): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(`${this.baseUrl}/auth/users`);
  }

  registerUser(request: RegisterRequest): Observable<AppUser> {
    return this.http.post<AppUser>(`${this.baseUrl}/auth/register`, request);
  }
}