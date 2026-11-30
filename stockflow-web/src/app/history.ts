
import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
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
  imports: [
    DatePipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTableModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1>Stock history</h1>
        <p class="subtitle">Track and review every inventory movement.</p>
      </div>
    </div>

    <!-- Summary cards -->
    <div class="summary">
      <div class="summary-card">
        <div class="summary-icon incoming">
          <mat-icon>south_west</mat-icon>
        </div>
        <div>
          <span class="summary-label">Stock received</span>
          <h2>+{{ incomingUnits() }}</h2>
          <span class="summary-hint">Units added</span>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon outgoing">
          <mat-icon>north_east</mat-icon>
        </div>
        <div>
          <span class="summary-label">Stock removed</span>
          <h2>-{{ outgoingUnits() }}</h2>
          <span class="summary-hint">Units removed</span>
        </div>
      </div>

      <div class="summary-card">
        <div class="summary-icon activity">
          <mat-icon>history</mat-icon>
        </div>
        <div>
          <span class="summary-label">Total movements</span>
          <h2>{{ movementCount() }}</h2>
          <span class="summary-hint">Records matching filters</span>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="filter-section">
      <div class="filter-heading">
        <div>
          <h3>Filter movements</h3>
          <span>Find specific inventory changes.</span>
        </div>

        <button mat-stroked-button type="button" (click)="clearFilters()">
          <mat-icon>refresh</mat-icon>
          Clear filters
        </button>
      </div>

      <div class="filters">
        <mat-form-field appearance="outline">
          <mat-label>Product</mat-label>
          <mat-select
            [ngModel]="productId"
            (ngModelChange)="productId = $event; applyFilters()">
            <mat-option [value]="null">All products</mat-option>
            @for (p of products(); track p.id) {
              <mat-option [value]="p.id">{{ p.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Movement type</mat-label>
          <mat-select
            [ngModel]="movementType"
            (ngModelChange)="movementType = $event; applyFilters()">
            <mat-option [value]="null">All types</mat-option>
            <mat-option value="InitialStock">Initial stock</mat-option>
            <mat-option value="Sale">Sale</mat-option>
            <mat-option value="Restock">Restock</mat-option>
            <mat-option value="Purchase">Purchase received</mat-option>
            <mat-option value="Cancellation">Order cancelled</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>From date</mat-label>
          <input
            matInput
            type="date"
            [ngModel]="fromDate"
            (ngModelChange)="fromDate = $event; applyFilters()"
          />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>To date</mat-label>
          <input
            matInput
            type="date"
            [ngModel]="toDate"
            (ngModelChange)="toDate = $event; applyFilters()"
          />
        </mat-form-field>
      </div>
    </div>

    <!-- Movement table -->
    <div class="table-section">
      <div class="table-heading">
        <div>
          <h3>Movement records</h3>
          <span>Showing up to 500 latest matching records.</span>
        </div>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" />
      }

      @if (loadError()) {
        <p class="error">{{ loadError() }}</p>
      }

      <div class="table-wrapper">
        <table mat-table [dataSource]="dataSource" class="table">

          <ng-container matColumnDef="createdAt">
            <th mat-header-cell *matHeaderCellDef>When</th>
            <td mat-cell *matCellDef="let m">
              {{ m.createdAt | date: 'medium' }}
            </td>
          </ng-container>

          <ng-container matColumnDef="productName">
            <th mat-header-cell *matHeaderCellDef>Product</th>
            <td mat-cell *matCellDef="let m">
              <strong>{{ m.productName }}</strong>
            </td>
          </ng-container>

          <ng-container matColumnDef="type">
            <th mat-header-cell *matHeaderCellDef>Movement type</th>
            <td mat-cell *matCellDef="let m">
              <span class="type-badge" [attr.data-type]="m.type">
                {{ label(m.type) }}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="change">
            <th mat-header-cell *matHeaderCellDef>Change</th>
            <td mat-cell *matCellDef="let m">
              <span class="change"
                [class.up]="m.change > 0"
                [class.down]="m.change < 0">
                {{ m.change > 0 ? '+' : '' }}{{ m.change }}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="quantityAfter">
            <th mat-header-cell *matHeaderCellDef>Stock after</th>
            <td mat-cell *matCellDef="let m">
              {{ m.quantityAfter }}
            </td>
          </ng-container>

          <ng-container matColumnDef="userEmail">
            <th mat-header-cell *matHeaderCellDef>Performed by</th>
            <td mat-cell *matCellDef="let m">
              {{ m.userEmail }}
            </td>
          </ng-container>

          <ng-container matColumnDef="note">
            <th mat-header-cell *matHeaderCellDef>Note</th>
            <td mat-cell *matCellDef="let m">
              {{ m.note || '—' }}
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="columns"></tr>
          <tr mat-row *matRowDef="let row; columns: columns"></tr>

          <tr class="mat-row" *matNoDataRow>
            <td class="empty" [attr.colspan]="columns.length">
              No stock movements found.
            </td>
          </tr>
        </table>
      </div>

      <mat-paginator
        [pageSizeOptions]="[10, 25, 50]"
        [pageSize]="10"
        showFirstLastButtons
      />
    </div>
  `,
  styles: [`
    .page-header {
      margin-bottom: 1.5rem;
    }

    .page-header h1 {
      margin: 0;
      font-size: 26px;
      font-weight: 600;
      color: #1e293b;
    }

    .subtitle {
      margin: 5px 0 0;
      color: #64748b;
      font-size: 14px;
    }

    .summary {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .summary-card {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 18px;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
    }

    .summary-icon {
      width: 44px;
      height: 44px;
      display: grid;
      place-items: center;
      border-radius: 10px;
    }

    .incoming {
      background: #e8f5ed;
      color: #16834b;
    }

    .outgoing {
      background: #fcebea;
      color: #c2413a;
    }

    .activity {
      background: #eef2ff;
      color: #4f46e5;
    }

    .summary-label {
      display: block;
      color: #64748b;
      font-size: 12px;
    }

    .summary-card h2 {
      margin: 3px 0;
      font-size: 24px;
      font-weight: 600;
      color: #1e293b;
    }

    .summary-hint {
      color: #94a3b8;
      font-size: 11px;
    }

    .filter-section,
    .table-section {
      padding: 18px;
      margin-bottom: 1.5rem;
      background: white;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
    }

    .filter-heading,
    .table-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .filter-heading h3,
    .table-heading h3 {
      margin: 0 0 4px;
      font-size: 15px;
      font-weight: 600;
      color: #1e293b;
    }

    .filter-heading span,
    .table-heading span {
      color: #64748b;
      font-size: 12px;
    }

    .filters {
      display: grid;
      grid-template-columns: repeat(4, minmax(150px, 1fr));
      gap: 12px;
    }

    .filters mat-form-field {
      width: 100%;
    }

    .table-wrapper {
      width: 100%;
      overflow-x: auto;
    }

    .table {
      width: 100%;
      min-width: 850px;
    }

    th.mat-mdc-header-cell {
      color: #64748b;
      font-size: 12px;
      font-weight: 600;
      background: #f8fafc;
    }

    td.mat-mdc-cell {
      color: #334155;
      font-size: 13px;
    }

    .type-badge {
      display: inline-block;
      padding: 4px 9px;
      border-radius: 20px;
      background: #f1f5f9;
      color: #475569;
      font-size: 11px;
      font-weight: 500;
    }

    .type-badge[data-type="Purchase"],
    .type-badge[data-type="Restock"],
    .type-badge[data-type="InitialStock"] {
      background: #e8f5ed;
      color: #16834b;
    }

    .type-badge[data-type="Sale"] {
      background: #fcebea;
      color: #b42318;
    }

    .type-badge[data-type="Cancellation"] {
      background: #eef2ff;
      color: #4338ca;
    }

    .change {
      font-weight: 600;
    }

    .up {
      color: #16834b;
    }

    .down {
      color: #c2413a;
    }

    .empty {
      padding: 2rem;
      color: #94a3b8;
      text-align: center;
    }

    .error {
      padding: 10px;
      margin: 0 0 12px;
      border-radius: 8px;
      background: #fef2f2;
      color: #b42318;
      font-size: 13px;
    }

    @media (max-width: 900px) {
      .filters {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    @media (max-width: 650px) {
      .summary {
        grid-template-columns: 1fr;
      }

      .filters {
        grid-template-columns: 1fr;
      }

      .filter-heading {
        align-items: flex-start;
        flex-direction: column;
      }
    }
  `]
})
export class History {
  private api = inject(ApiService);
  private notify = inject(Notify);

  columns = [
    'createdAt',
    'productName',
    'type',
    'change',
    'quantityAfter',
    'userEmail',
    'note'
  ];

  dataSource = new MatTableDataSource<StockMovement>([]);
  movements = signal<StockMovement[]>([]);

  products = signal<Product[]>([]);
  loading = signal(true);
  loadError = signal<string | null>(null);

  productId: number | null = null;
  movementType: string | null = null;
  fromDate = '';
  toDate = '';

  private paginator = viewChild(MatPaginator);

  incomingUnits = computed(() =>
    this.movements()
      .filter(m => m.change > 0)
      .reduce((total, m) => total + m.change, 0)
  );

  outgoingUnits = computed(() =>
    Math.abs(
      this.movements()
        .filter(m => m.change < 0)
        .reduce((total, m) => total + m.change, 0)
    )
  );

  movementCount = computed(() => this.movements().length);

  constructor() {
    effect(() => {
      this.dataSource.paginator = this.paginator() ?? null;
    });

    this.api.getProducts().subscribe({
      next: data => this.products.set(data),
      error: err => this.notify.error(
        errorMessage(err, 'Could not load products.')
      )
    });

    this.load();
  }

  label(type: string): string {
    return TYPE_LABELS[type] ?? type;
  }

  applyFilters() {
    this.paginator()?.firstPage();
    this.load();
  }

  clearFilters() {
    this.productId = null;
    this.movementType = null;
    this.fromDate = '';
    this.toDate = '';
    this.applyFilters();
  }

  load() {
    if (this.fromDate && this.toDate && this.fromDate > this.toDate) {
      this.loading.set(false);
      this.loadError.set('From date cannot be after to date.');
      this.movements.set([]);
      this.dataSource.data = [];
      return;
    }

    this.loading.set(true);
    this.loadError.set(null);

    this.api.getMovements(
      this.productId,
      this.movementType,
      this.fromDate || null,
      this.toDate || null,
      500
    ).subscribe({
      next: data => {
        this.movements.set(data);
        this.dataSource.data = data;
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.loadError.set(
          errorMessage(err, 'Could not load the stock history.')
        );
        this.movements.set([]);
        this.dataSource.data = [];
        this.notify.error(
          errorMessage(err, 'Could not load the stock history.')
        );
      }
    });
  }
}
