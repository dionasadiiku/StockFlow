import { Component, inject, signal } from '@angular/core';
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

    <table mat-table [dataSource]="suppliers()" class="table">
      <ng-container matColumnDef="name">
        <th mat-header-cell *matHeaderCellDef>Name</th>
        <td mat-cell *matCellDef="let s">{{ s.name }}</td>
      </ng-container>

      <ng-container matColumnDef="email">
        <th mat-header-cell *matHeaderCellDef>Email</th>
        <td mat-cell *matCellDef="let s">{{ s.email }}</td>
      </ng-container>

      <ng-container matColumnDef="phone">
        <th mat-header-cell *matHeaderCellDef>Phone</th>
        <td mat-cell *matCellDef="let s">{{ s.phone }}</td>
      </ng-container>

      <ng-container matColumnDef="actions">
        <th mat-header-cell *matHeaderCellDef></th>
        <td mat-cell *matCellDef="let s" class="actions">
          <button mat-icon-button type="button" matTooltip="Edit" (click)="openEdit(s)">
            <mat-icon>edit</mat-icon>
          </button>
          <button mat-icon-button type="button" matTooltip="Delete" (click)="remove(s)">
            <mat-icon>delete</mat-icon>
          </button>
        </td>
      </ng-container>

      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row *matRowDef="let row; columns: columns"></tr>

      <tr class="mat-row" *matNoDataRow>
        <td class="empty" [attr.colspan]="columns.length">No suppliers yet.</td>
      </tr>
    </table>
  `,
  styles: [`
    .header { display: flex; align-items: center; }
    .spacer { flex: 1 1 auto; }
    .table { width: 100%; margin-top: 0.5rem; }
    .empty { padding: 1rem; text-align: center; }
    .actions { white-space: nowrap; text-align: right; }
  `]
})
export class Suppliers {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  private notify = inject(Notify);

  columns = ['name', 'email', 'phone', 'actions'];
  suppliers = signal<Supplier[]>([]);

  constructor() {
    this.load();
  }

  load() {
    this.api.getSuppliers().subscribe({
      next: data => this.suppliers.set(data),
      error: err => this.notify.error(errorMessage(err, 'Could not load suppliers.'))
    });
  }

  openCreate() {
    this.dialog
      .open(SupplierDialog, { width: '440px', data: { supplier: null } })
      .afterClosed()
      .subscribe((result?: SupplierRequest) => {
        if (!result) return;
        this.api.createSupplier(result).subscribe({
          next: s => { this.notify.success(`Added "${s.name}"`); this.load(); },
          error: err => this.notify.error(errorMessage(err, 'Could not add the supplier.'))
        });
      });
  }

  openEdit(s: Supplier) {
    this.dialog
      .open(SupplierDialog, { width: '440px', data: { supplier: s } })
      .afterClosed()
      .subscribe((result?: SupplierRequest) => {
        if (!result) return;
        this.api.updateSupplier(s.id, result).subscribe({
          next: () => { this.notify.success(`Updated "${result.name}"`); this.load(); },
          error: err => this.notify.error(errorMessage(err, 'Could not update the supplier.'))
        });
      });
  }

  remove(s: Supplier) {
    this.dialog
      .open(ConfirmDialog, {
        width: '400px',
        data: { title: 'Delete supplier', message: `Delete "${s.name}"?`, confirmText: 'Delete' }
      })
      .afterClosed()
      .subscribe((confirmed?: boolean) => {
        if (!confirmed) return;
        this.api.deleteSupplier(s.id).subscribe({
          next: () => { this.notify.success(`Deleted "${s.name}"`); this.load(); },
          error: err => this.notify.error(errorMessage(err, 'Could not delete the supplier.'))
        });
      });
  }
}