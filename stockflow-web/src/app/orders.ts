import { Component, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatSelectModule } from '@angular/material/select';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { ConfirmDialog } from './confirm-dialog';
import { CreateOrderRequest, Order, Product } from './models';
import { Notify } from './notify.service';
import { errorMessage } from './util';

// One line of the order being built, before it is sent to the API
interface DraftLine {
  productId: number;
  productName: string;
  quantity: number;
}

@Component({
  selector: 'app-orders',
  imports: [
    CurrencyPipe, DatePipe, FormsModule,
    MatButtonModule, MatCardModule, MatExpansionModule, MatFormFieldModule,
    MatIconModule, MatInputModule, MatListModule, MatSelectModule
  ],
  template: `
    <h1>Orders</h1>

    <mat-card class="card">
      <mat-card-header>
        <mat-card-title>New order</mat-card-title>
      </mat-card-header>

      <mat-card-content class="content">
        <mat-form-field appearance="outline">
          <mat-label>Customer name</mat-label>
          <input matInput [(ngModel)]="customerName" />
        </mat-form-field>

        <div class="row">
          <mat-form-field appearance="outline" class="grow">
            <mat-label>Product</mat-label>
            <mat-select [(ngModel)]="selectedProductId">
              @for (p of products(); track p.id) {
                <mat-option [value]="p.id" [disabled]="p.quantity === 0">
                  {{ p.name }} ({{ p.quantity }} in stock)
                </mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="qty">
            <mat-label>Quantity</mat-label>
            <input matInput type="number" min="1" [(ngModel)]="quantity" />
          </mat-form-field>

          <button mat-stroked-button type="button" (click)="addLine()" [disabled]="!selectedProductId">
            <mat-icon>add</mat-icon> Add
          </button>
        </div>

        @if (lines().length > 0) {
          <mat-list>
            @for (l of lines(); track l.productId) {
              <mat-list-item>
                <span matListItemTitle>{{ l.productName }} x {{ l.quantity }}</span>
                <button matListItemMeta mat-icon-button type="button" (click)="removeLine(l.productId)">
                  <mat-icon>close</mat-icon>
                </button>
              </mat-list-item>
            }
          </mat-list>
        }
      </mat-card-content>

      <mat-card-actions align="end">
        <button mat-flat-button type="button" [disabled]="!canPlace()" (click)="placeOrder()">
          Place order
        </button>
      </mat-card-actions>
    </mat-card>

    <h2>Order history</h2>

    <mat-accordion>
      @for (o of orders(); track o.id) {
        <mat-expansion-panel>
          <mat-expansion-panel-header>
            <mat-panel-title>
              #{{ o.id }} {{ o.customerName }}
              <span class="badge" [class.cancelled]="o.status === 'Cancelled'">{{ o.status }}</span>
            </mat-panel-title>
            <mat-panel-description>{{ o.createdAt | date: 'medium' }} | {{ o.total | currency }}</mat-panel-description>
          </mat-expansion-panel-header>

          <ul class="items">
            @for (i of o.items; track i.productId) {
              <li>{{ i.productName }} x {{ i.quantity }} at {{ i.unitPrice | currency }} each</li>
            }
          </ul>

          @if (auth.isAdmin() && o.status !== 'Cancelled') {
            <div class="actions">
              <button mat-stroked-button type="button" (click)="cancel(o)">
                <mat-icon>cancel</mat-icon> Cancel order
              </button>
            </div>
          }
        </mat-expansion-panel>
      } @empty {
        <p>No orders yet.</p>
      }
    </mat-accordion>
  `,
  styles: [`
    .card { margin-bottom: 1.5rem; }
    .content { display: flex; flex-direction: column; padding-top: 1rem; }
    .row { display: flex; gap: 0.5rem; align-items: center; }
    .grow { flex: 1; }
    .qty { width: 120px; }
    .items { margin: 0; padding-left: 1.2rem; }
    .actions { margin-top: 1rem; }
    .badge { margin-left: 0.75rem; padding: 2px 10px; border-radius: 12px; font-size: 12px; background: #e6f4ea; color: #137333; }
    .badge.cancelled { background: #fce8e6; color: #b3261e; }
  `]
})
export class Orders {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  private notify = inject(Notify);
  auth = inject(AuthService);

  products = signal<Product[]>([]);
  orders = signal<Order[]>([]);
  lines = signal<DraftLine[]>([]);

  customerName = '';
  selectedProductId: number | null = null;
  quantity = 1;

  constructor() {
    this.loadProducts();
    this.loadOrders();
  }

  loadProducts() {
    this.api.getProducts().subscribe({
      next: data => this.products.set(data),
      error: err => this.notify.error(errorMessage(err, 'Could not load products.'))
    });
  }

  loadOrders() {
    this.api.getOrders().subscribe({
      next: data => this.orders.set(data),
      error: err => this.notify.error(errorMessage(err, 'Could not load orders.'))
    });
  }

  addLine() {
    const product = this.products().find(p => p.id === this.selectedProductId);
    if (!product || !Number.isInteger(this.quantity) || this.quantity < 1) return;

    const qty = this.quantity;
    this.lines.update(ls => {
      const existing = ls.find(l => l.productId === product.id);
      return existing
        ? ls.map(l => (l.productId === product.id ? { ...l, quantity: l.quantity + qty } : l))
        : [...ls, { productId: product.id, productName: product.name, quantity: qty }];
    });

    this.selectedProductId = null;
    this.quantity = 1;
  }

  removeLine(productId: number) {
    this.lines.update(ls => ls.filter(l => l.productId !== productId));
  }

  canPlace(): boolean {
    return this.customerName.trim().length > 0 && this.lines().length > 0;
  }

  placeOrder() {
    const request: CreateOrderRequest = {
      customerName: this.customerName.trim(),
      items: this.lines().map(l => ({ productId: l.productId, quantity: l.quantity }))
    };

    this.api.createOrder(request).subscribe({
      next: order => {
        this.notify.success(`Order #${order.id} placed`);
        this.customerName = '';
        this.lines.set([]);
        this.loadOrders();
        this.loadProducts(); // stock changed
      },
      error: err => this.notify.error(errorMessage(err, 'Could not place the order.'))
    });
  }

  cancel(order: Order) {
    this.dialog
      .open(ConfirmDialog, {
        width: '420px',
        data: {
          title: 'Cancel order',
          message: `Cancel order #${order.id}? The products will be put back in stock.`,
          confirmText: 'Cancel order'
        }
      })
      .afterClosed()
      .subscribe((confirmed?: boolean) => {
        if (!confirmed) return;

        this.api.cancelOrder(order.id).subscribe({
          next: () => {
            this.notify.success(`Order #${order.id} cancelled`);
            this.loadOrders();
            this.loadProducts();
          },
          error: err => this.notify.error(errorMessage(err, 'Could not cancel the order.'))
        });
      });
  }
}