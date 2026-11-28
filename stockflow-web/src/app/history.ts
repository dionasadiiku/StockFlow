import { Component, effect, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { ApiService } from './api.service';
import { Product, StockMovement } from './models';
import { Notify } from './notify.service';
import { errorMessage } from './util';

const TYPE_LABELS: Record<string, string> = {
  InitialStock: 'Initial stock',
  Sale: 'Sale',
  Restock: 'Restock',
  Cancellation: 'Order cancelled',
  Purchase: 'Purchase received'
};

@Component({
  selector: 'app-history',
  imports: [DatePipe, FormsModule, MatFormFieldModule, MatPaginatorModule, MatProgressBarModule, MatSelectModule, MatTableModule],
  template: `
    <h1>Stock history</h1>

    <mat-form-field appearance="outline" class="filter">
      <mat-label>Product</mat-label>
      <mat-select [ngModel]="productId" (ngModelChange)="productId = $event; load()">
        <mat-option [value]="null">All products</mat-option>
        @for (p of products(); track p.id) {
          <mat-option [value]="p.id">{{ p.name }}</mat-option>
        }
      </mat-select>
    </mat-form-field>

    @if (loading()) {
      <mat-progress-bar mode="indeterminate" />
    }

    <table mat-table [dataSource]="dataSource" class="table">
      <ng-container matColumnDef="createdAt">
        <th mat-header-cell *matHeaderCellDef>When</th>
        <td mat-cell *matCellDef="let m">{{ m.createdAt | date: 'medium' }}</td>
      </ng-container>

      <ng-container matColumnDef="productName">
        <th mat-header-cell *matHeaderCellDef>Product</th>
        <td mat-cell *matCellDef="let m">{{ m.productName }}</td>
      </ng-container>

      <ng-container matColumnDef="type">
        <th mat-header-cell *matHeaderCellDef>Type</th>
        <td mat-cell *matCellDef="let m">{{ label(m.type) }}</td>
      </ng-container>

      <ng-container matColumnDef="change">
        <th mat-header-cell *matHeaderCellDef>Change</th>
        <td mat-cell *matCellDef="let m">
          <span [class.up]="m.change > 0" [class.down]="m.change < 0">
            {{ m.change > 0 ? '+' : '' }}{{ m.change }}
          </span>
        </td>
      </ng-container>

      <ng-container matColumnDef="quantityAfter">
        <th mat-header-cell *matHeaderCellDef>Stock after</th>
        <td mat-cell *matCellDef="let m">{{ m.quantityAfter }}</td>
      </ng-container>

      <ng-container matColumnDef="userEmail">
        <th mat-header-cell *matHeaderCellDef>By</th>
        <td mat-cell *matCellDef="let m">{{ m.userEmail }}</td>
      </ng-container>

      <ng-container matColumnDef="note">
        <th mat-header-cell *matHeaderCellDef>Note</th>
        <td mat-cell *matCellDef="let m">{{ m.note }}</td>
      </ng-container>

      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row *matRowDef="let row; columns: columns"></tr>

      <tr class="mat-row" *matNoDataRow>
        <td class="empty" [attr.colspan]="columns.length">No stock movements yet.</td>
      </tr>
    </table>

    <mat-paginator [pageSizeOptions]="[10, 25, 50]" [pageSize]="10" showFirstLastButtons />
  `,
  styles: [`
    .filter { width: 320px; }
    .table { width: 100%; }
    .empty { padding: 1rem; text-align: center; }
    .up { color: #137333; font-weight: 500; }
    .down { color: #b3261e; font-weight: 500; }
  `]
})
export class History {
  private api = inject(ApiService);
  private notify = inject(Notify);

  columns = ['createdAt', 'productName', 'type', 'change', 'quantityAfter', 'userEmail', 'note'];
  dataSource = new MatTableDataSource<StockMovement>([]);
  products = signal<Product[]>([]);
  loading = signal(true);
  productId: number | null = null;

  private paginator = viewChild(MatPaginator);

  constructor() {
    // Connect paging once the table exists in the page
    effect(() => {
      this.dataSource.paginator = this.paginator() ?? null;
    });

    this.api.getProducts().subscribe(data => this.products.set(data));
    this.load();
  }

  label(type: string): string {
    return TYPE_LABELS[type] ?? type;
  }

  load() {
    this.loading.set(true);
    this.api.getMovements(this.productId).subscribe({
      next: data => {
        this.dataSource.data = data;
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.notify.error(errorMessage(err, 'Could not load the stock history.'));
      }
    });
  }
}