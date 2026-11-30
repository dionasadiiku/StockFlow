import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ApiService } from './api.service';
import { ConfirmDialog } from './confirm-dialog';
import { Supplier, SupplierRequest } from './models';
import { Notify } from './notify.service';
import { SupplierDialog } from './supplier-dialog';
import { SupplierHistoryDialog } from './supplier-history-dialog';
import { errorMessage } from './util';

@Component({
  selector: 'app-suppliers',
  imports: [MatButtonModule, MatIconModule, MatTableModule, MatTooltipModule],
  template: `
    <div class="header">
      <h1>Suppliers</h1>
      <span class="spacer"></span>
      <button mat-flat-button type="button" (click)="openCreate()">
        <mat-icon>add</mat-icon> Add supplier
      </button>
    </div>

    <div class="toolbar">
      <input
        type="search"
        placeholder="Search suppliers..."
        [value]="searchTerm()"
        (input)="filterSuppliers($event)"
      />
      <span class="count">
        {{ filteredSuppliers().length }}
        {{ filteredSuppliers().length === 1 ? 'supplier' : 'suppliers' }}
      </span>
    </div>

    <table mat-table [dataSource]="filteredSuppliers()" class="table">

      <ng-container matColumnDef="name">
        <th mat-header-cell *matHeaderCellDef>Name</th>
        <td mat-cell *matCellDef="let s">{{ s.name }}</td>
      </ng-container>

      <ng-container matColumnDef="contactPerson">
        <th mat-header-cell *matHeaderCellDef>Contact Person</th>
        <td mat-cell *matCellDef="let s">
          {{ s.contactPerson || '—' }}
        </td>
      </ng-container>

      <ng-container matColumnDef="email">
        <th mat-header-cell *matHeaderCellDef>Email</th>
        <td mat-cell *matCellDef="let s">{{ s.email || '—' }}</td>
      </ng-container>

      <ng-container matColumnDef="phone">
        <th mat-header-cell *matHeaderCellDef>Phone</th>
        <td mat-cell *matCellDef="let s">{{ s.phone || '—' }}</td>
      </ng-container>

      <ng-container matColumnDef="address">
        <th mat-header-cell *matHeaderCellDef>Address</th>
        <td mat-cell *matCellDef="let s">{{ s.address || '—' }}</td>
      </ng-container>

      <ng-container matColumnDef="actions">
        <th mat-header-cell *matHeaderCellDef></th>
        <td mat-cell *matCellDef="let s" class="actions">
          <button
            mat-icon-button
            type="button"
            matTooltip="Order history"
            (click)="openHistory(s)">
            <mat-icon>history</mat-icon>
          </button>

          <button
            mat-icon-button
            type="button"
            matTooltip="Edit"
            (click)="openEdit(s)">
            <mat-icon>edit</mat-icon>
          </button>

          <button
            mat-icon-button
            type="button"
            matTooltip="Delete"
            (click)="remove(s)">
            <mat-icon>delete</mat-icon>
          </button>
        </td>
      </ng-container>

      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row *matRowDef="let row; columns: columns"></tr>

      <tr class="mat-row" *matNoDataRow>
        <td class="empty" [attr.colspan]="columns.length">
          {{ searchTerm() ? 'No matching suppliers.' : 'No suppliers yet.' }}
        </td>
      </tr>
    </table>
  `,
  styles: [`
    .header {
      display: flex;
      align-items: center;
    }

    .spacer {
      flex: 1 1 auto;
    }

    .toolbar {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin: 1rem 0 0.5rem;
    }

    .toolbar input {
      width: 320px;
      max-width: 100%;
      padding: 0.65rem 0.8rem;
      border: 1px solid #d1d5db;
      border-radius: 6px;
      outline: none;
      font: inherit;
      background: white;
    }

    .toolbar input:focus {
      border-color: #64748b;
    }

    .count {
      color: #64748b;
      font-size: 0.85rem;
    }

    .table {
      width: 100%;
      margin-top: 0.5rem;
    }

    .empty {
      padding: 1rem;
      text-align: center;
    }

    .actions {
      white-space: nowrap;
      text-align: right;
    }
  `]
})
export class Suppliers {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  private notify = inject(Notify);

  columns = [
    'name',
    'contactPerson',
    'email',
    'phone',
    'address',
    'actions'
  ];

  suppliers = signal<Supplier[]>([]);
  searchTerm = signal('');

  filteredSuppliers = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();

    if (!term) {
      return this.suppliers();
    }

    return this.suppliers().filter(s =>
      [
        s.name,
        s.contactPerson,
        s.email,
        s.phone,
        s.address
      ].some(value => value?.toLowerCase().includes(term))
    );
  });

  constructor() {
    this.load();
  }

  filterSuppliers(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
  }

  load() {
    this.api.getSuppliers().subscribe({
      next: data => this.suppliers.set(data),
      error: err => this.notify.error(
        errorMessage(err, 'Could not load suppliers.')
      )
    });
  }

  openCreate() {
    this.dialog
      .open(SupplierDialog, {
        width: '440px',
        data: { supplier: null }
      })
      .afterClosed()
      .subscribe((result?: SupplierRequest) => {
        if (!result) return;

        this.api.createSupplier(result).subscribe({
          next: s => {
            this.notify.success(`Added "${s.name}"`);
            this.load();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not add the supplier.')
          )
        });
      });
  }

  openEdit(s: Supplier) {
    this.dialog
      .open(SupplierDialog, {
        width: '440px',
        data: { supplier: s }
      })
      .afterClosed()
      .subscribe((result?: SupplierRequest) => {
        if (!result) return;

        this.api.updateSupplier(s.id, result).subscribe({
          next: () => {
            this.notify.success(`Updated "${result.name}"`);
            this.load();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not update the supplier.')
          )
        });
      });
  }

  openHistory(s: Supplier) {
    this.dialog.open(SupplierHistoryDialog, {
      width: '850px',
      maxWidth: '95vw',
      data: s
    });
  }

  remove(s: Supplier) {
    this.dialog
      .open(ConfirmDialog, {
        width: '400px',
        data: {
          title: 'Delete supplier',
          message: `Delete "${s.name}"?`,
          confirmText: 'Delete'
        }
      })
      .afterClosed()
      .subscribe((confirmed?: boolean) => {
        if (!confirmed) return;

        this.api.deleteSupplier(s.id).subscribe({
          next: () => {
            this.notify.success(`Deleted "${s.name}"`);
            this.load();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not delete the supplier.')
          )
        });
      });
  }
}