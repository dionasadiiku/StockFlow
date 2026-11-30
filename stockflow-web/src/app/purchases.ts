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
import { ConfirmDialog } from './confirm-dialog';
import { CreatePurchaseOrderRequest, Product, PurchaseOrder, Supplier } from './models';
import { Notify } from './notify.service';
import { errorMessage } from './util';
import { ReceivePurchaseOrderDialog } from './receive-purchase-order-dialog';

// One line of the purchase order being built, before it is sent to the API
interface DraftLine {
  productId: number;
  productName: string;
  quantity: number;
  unitCost: number;
}

@Component({
  selector: 'app-purchases',
  imports: [
    CurrencyPipe, DatePipe, FormsModule,
    MatButtonModule, MatCardModule, MatExpansionModule, MatFormFieldModule,
    MatIconModule, MatInputModule, MatListModule, MatSelectModule
  ],
  template: `
    <h1>Purchase orders</h1>

    <mat-card class="card">
      <mat-card-header>
        <mat-card-title>New purchase order</mat-card-title>
      </mat-card-header>

      <mat-card-content class="content">
        <mat-form-field appearance="outline">
          <mat-label>Supplier</mat-label>
          <mat-select [(ngModel)]="supplierId">
            @for (s of suppliers(); track s.id) {
              <mat-option [value]="s.id">{{ s.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <div class="row">
          <mat-form-field appearance="outline" class="grow">
            <mat-label>Product</mat-label>
            <mat-select [(ngModel)]="selectedProductId">
              @for (p of products(); track p.id) {
                <mat-option [value]="p.id">{{ p.name }} ({{ p.quantity }} in stock)</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="num">
            <mat-label>Quantity</mat-label>
            <input matInput type="number" min="1" [(ngModel)]="quantity" />
          </mat-form-field>

          <mat-form-field appearance="outline" class="num">
            <mat-label>Unit cost</mat-label>
            <input matInput type="number" min="0.01" step="0.01" [(ngModel)]="unitCost" />
          </mat-form-field>

          <button mat-stroked-button type="button" (click)="addLine()" [disabled]="!selectedProductId">
            <mat-icon>add</mat-icon> Add
          </button>
        </div>

        @if (lines().length > 0) {
          <mat-list>
            @for (l of lines(); track l.productId) {
              <mat-list-item>
                <span matListItemTitle>{{ l.productName }} x {{ l.quantity }} at {{ l.unitCost | currency }}</span>
                <button matListItemMeta mat-icon-button type="button" (click)="removeLine(l.productId)">
                  <mat-icon>close</mat-icon>
                </button>
              </mat-list-item>
            }
          </mat-list>
          <p class="total">Total: {{ draftTotal() | currency }}</p>
        }
      </mat-card-content>

      <mat-card-actions align="end">
        <button mat-flat-button type="button" [disabled]="!canCreate()" (click)="create()">
          Create purchase order
        </button>
      </mat-card-actions>
    </mat-card>

    <h2>History</h2>

    <mat-accordion>
      @for (o of orders(); track o.id) {
        <mat-expansion-panel>
          <mat-expansion-panel-header>
            <mat-panel-title>
              #{{ o.id }} {{ o.supplierName }}
              <span class="badge" [class.received]="o.status === 'Received'" [class.cancelled]="o.status === 'Cancelled'">
                {{ o.status }}
              </span>
            </mat-panel-title>
            <mat-panel-description>{{ o.createdAt | date: 'medium' }} | {{ o.total | currency }}</mat-panel-description>
          </mat-expansion-panel-header>

          <ul class="items">
            @for (i of o.items; track i.productId) {
              <li>
                <strong>{{ i.productName }}</strong>
                — Ordered: {{ i.quantity }},
                Received: {{ i.receivedQuantity }},
                Remaining: {{ i.remainingQuantity }}
                ({{ i.unitCost | currency }} each)
              </li>
            }
          </ul>

          @if (o.receivedAt) {
            <p class="note">Received on {{ o.receivedAt | date: 'medium' }}</p>
          }

          @if (o.status === 'Pending' || o.status === 'PartiallyReceived') {
            <div class="actions">
              <button mat-flat-button type="button" (click)="receive(o)">
                <mat-icon>inventory</mat-icon> Receive goods
              </button>
              <button mat-stroked-button type="button" (click)="cancel(o)">
                <mat-icon>cancel</mat-icon> Cancel
              </button>
            </div>
          }
        </mat-expansion-panel>
      } @empty {
        <p>No purchase orders yet.</p>
      }
    </mat-accordion>
  `,
  styles: [`
    .card { margin-bottom: 1.5rem; }
    .content { display: flex; flex-direction: column; padding-top: 1rem; }
    .row { display: flex; gap: 0.5rem; align-items: center; }
    .grow { flex: 1; }
    .num { width: 130px; }
    .total { font-weight: 500; margin: 0.5rem 1rem; }
    .items { margin: 0; padding-left: 1.2rem; }
    .note { opacity: 0.7; }
    .actions { display: flex; gap: 0.5rem; margin-top: 1rem; }
    .badge { margin-left: 0.75rem; padding: 2px 10px; border-radius: 12px; font-size: 12px; background: #fff3cd; color: #8a6d00; }
    .badge.received { background: #e6f4ea; color: #137333; }
    .badge.cancelled { background: #fce8e6; color: #b3261e; }
  `]
})
export class Purchases {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  private notify = inject(Notify);

  suppliers = signal<Supplier[]>([]);
  products = signal<Product[]>([]);
  orders = signal<PurchaseOrder[]>([]);
  lines = signal<DraftLine[]>([]);

  supplierId: number | null = null;
  selectedProductId: number | null = null;
  quantity = 1;
  unitCost = 0;

  constructor() {
    this.api.getSuppliers().subscribe(data => this.suppliers.set(data));
    this.loadProducts();
    this.loadOrders();
  }

  loadProducts() {
    this.api.getProducts().subscribe(data => this.products.set(data));
  }

  loadOrders() {
    this.api.getPurchaseOrders().subscribe({
      next: data => this.orders.set(data),
      error: err => this.notify.error(errorMessage(err, 'Could not load purchase orders.'))
    });
  }

  addLine() {
    const product = this.products().find(p => p.id === this.selectedProductId);
    if (!product || !Number.isInteger(this.quantity) || this.quantity < 1 || !(this.unitCost > 0)) {
      this.notify.error('Choose a product, a whole quantity of at least 1 and a unit cost above 0.');
      return;
    }

    const line: DraftLine = {
      productId: product.id,
      productName: product.name,
      quantity: this.quantity,
      unitCost: this.unitCost
    };

    // A product can appear only once: adding it again replaces the line
    this.lines.update(ls => [...ls.filter(l => l.productId !== product.id), line]);

    this.selectedProductId = null;
    this.quantity = 1;
    this.unitCost = 0;
  }

  removeLine(productId: number) {
    this.lines.update(ls => ls.filter(l => l.productId !== productId));
  }

  draftTotal(): number {
    return this.lines().reduce((sum, l) => sum + l.quantity * l.unitCost, 0);
  }

  canCreate(): boolean {
    return !!this.supplierId && this.lines().length > 0;
  }

  create() {
    const request: CreatePurchaseOrderRequest = {
      supplierId: this.supplierId!,
      items: this.lines().map(l => ({ productId: l.productId, quantity: l.quantity, unitCost: l.unitCost }))
    };

    this.api.createPurchaseOrder(request).subscribe({
      next: order => {
        this.notify.success(`Purchase order #${order.id} created`);
        this.supplierId = null;
        this.lines.set([]);
        this.loadOrders();
      },
      error: err => this.notify.error(errorMessage(err, 'Could not create the purchase order.'))
    });
  }

receive(order: PurchaseOrder) {
  this.dialog
    .open(ReceivePurchaseOrderDialog, {
      width: '560px',
      maxWidth: '95vw',
      data: order
    })
    .afterClosed()
    .subscribe((items?: { purchaseOrderItemId: number; quantity: number }[]) => {
      if (!items || items.length === 0) return;

      this.api.receivePurchaseOrder(order.id, items).subscribe({
        next: updated => {
          const message = updated.status === 'Received'
            ? `Purchase order #${order.id} fully received.`
            : `Purchase order #${order.id} partially received.`;

          this.notify.success(message);
          this.loadOrders();
          this.loadProducts();
        },
        error: err => this.notify.error(
          errorMessage(err, 'Could not receive the purchase order.')
        )
      });
    });
}

  cancel(order: PurchaseOrder) {
    this.dialog
      .open(ConfirmDialog, {
        width: '420px',
        data: {
          title: 'Cancel purchase order',
          message: `Cancel purchase order #${order.id}? The stock will not change.`,
          confirmText: 'Cancel order'
        }
      })
      .afterClosed()
      .subscribe((confirmed?: boolean) => {
        if (!confirmed) return;

        this.api.cancelPurchaseOrder(order.id).subscribe({
          next: () => { this.notify.success(`Purchase order #${order.id} cancelled`); this.loadOrders(); },
          error: err => this.notify.error(errorMessage(err, 'Could not cancel the purchase order.'))
        });
      });
  }
}