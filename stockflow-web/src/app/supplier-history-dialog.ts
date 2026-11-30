import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { ApiService } from './api.service';
import { PurchaseOrder, Supplier } from './models';
import { Notify } from './notify.service';
import { errorMessage } from './util';

@Component({
  selector: 'app-supplier-history-dialog',
  imports: [
    DatePipe,
    MatDialogModule,
    MatButtonModule,
    MatTableModule
  ],
  template: `
    <h2 mat-dialog-title>{{ data.name }} – Order History</h2>

    <mat-dialog-content>
      @if (loading()) {
        <p>Loading purchase orders...</p>
      } @else {
        <div class="summary">
          <div>
            <span>Total orders</span>
            <strong>{{ orders().length }}</strong>
          </div>

          <div>
            <span>Total value</span>
            <strong>{{ totalValue().toFixed(2) }}</strong>
          </div>
        </div>

        <table mat-table [dataSource]="orders()" class="table">
          <ng-container matColumnDef="id">
            <th mat-header-cell *matHeaderCellDef>Order</th>
            <td mat-cell *matCellDef="let o">#{{ o.id }}</td>
          </ng-container>

          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>Date</th>
            <td mat-cell *matCellDef="let o">
              {{ o.createdAt | date:'mediumDate' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="status">
            <th mat-header-cell *matHeaderCellDef>Status</th>
            <td mat-cell *matCellDef="let o">{{ o.status }}</td>
          </ng-container>

          <ng-container matColumnDef="items">
            <th mat-header-cell *matHeaderCellDef>Items</th>
            <td mat-cell *matCellDef="let o">{{ o.items.length }}</td>
          </ng-container>

          <ng-container matColumnDef="total">
            <th mat-header-cell *matHeaderCellDef>Total</th>
            <td mat-cell *matCellDef="let o">
              {{ o.total.toFixed(2) }}
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>

          <tr class="mat-row" *matNoDataRow>
            <td class="empty" [attr.colspan]="columns.length">
              No purchase orders found.
            </td>
          </tr>
        </table>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Close</button>
    </mat-dialog-actions>
  `,
  styles: [`
    .summary {
      display: flex;
      gap: 2rem;
      margin-bottom: 1rem;
    }

    .summary div {
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
    }

    .summary span {
      color: #64748b;
      font-size: 0.85rem;
    }

    .summary strong {
      font-size: 1.2rem;
    }

    .table {
      width: 100%;
    }

    .empty {
      padding: 1rem;
      text-align: center;
    }
  `]
})
export class SupplierHistoryDialog {
  data = inject<Supplier>(MAT_DIALOG_DATA);

  private api = inject(ApiService);
  private notify = inject(Notify);

  orders = signal<PurchaseOrder[]>([]);
  loading = signal(true);

  columns = ['id', 'date', 'status', 'items', 'total'];

  constructor() {
    this.api.getPurchaseOrdersBySupplier(this.data.id).subscribe({
      next: data => {
        this.orders.set(data);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.notify.error(
          errorMessage(err, 'Could not load purchase order history.')
        );
      }
    });
  }

  totalValue() {
    return this.orders().reduce(
      (sum, order) => sum + order.total,
      0
    );
  }
}