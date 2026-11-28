import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Supplier, SupplierRequest } from './models';

export interface SupplierDialogData {
  supplier: Supplier | null; // null means we are adding a new supplier
}

@Component({
  selector: 'app-supplier-dialog',
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data.supplier ? 'Edit supplier' : 'Add supplier' }}</h2>

    <form #f="ngForm" (ngSubmit)="submit()">
      <mat-dialog-content class="content">
        <mat-form-field appearance="outline">
          <mat-label>Name</mat-label>
          <input matInput name="name" [(ngModel)]="model.name" required maxlength="200" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Email (optional)</mat-label>
          <input matInput type="email" name="email" [(ngModel)]="model.email" maxlength="256" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Phone (optional)</mat-label>
          <input matInput name="phone" [(ngModel)]="model.phone" maxlength="50" />
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="ref.close()">Cancel</button>
        <button mat-flat-button type="submit" [disabled]="f.invalid">Save</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`.content { display: flex; flex-direction: column; min-width: 380px; padding-top: 0.5rem; }`]
})
export class SupplierDialog {
  data = inject<SupplierDialogData>(MAT_DIALOG_DATA);
  ref = inject<MatDialogRef<SupplierDialog, SupplierRequest>>(MatDialogRef);

  // Pre-filled when editing, empty when adding
  model: SupplierRequest = this.data.supplier
    ? { name: this.data.supplier.name, email: this.data.supplier.email, phone: this.data.supplier.phone }
    : { name: '', email: null, phone: null };

  submit() {
    // An empty optional field is sent as null: the API rejects an empty string as an email
    this.ref.close({
      name: this.model.name.trim(),
      email: this.model.email?.trim() || null,
      phone: this.model.phone?.trim() || null
    });
  }
}