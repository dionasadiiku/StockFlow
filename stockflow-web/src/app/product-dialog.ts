import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Category, CreateProductRequest, Product } from './models';

export interface ProductDialogData {
  categories: Category[];
  product: Product | null; // null means we are adding a new product
}

@Component({
  selector: 'app-product-dialog',
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>{{ data.product ? 'Edit product' : 'Add product' }}</h2>

    <form #f="ngForm" (ngSubmit)="submit()">
      <mat-dialog-content class="content">
        <mat-form-field appearance="outline">
          <mat-label>Name</mat-label>
          <input matInput name="name" [(ngModel)]="model.name" required maxlength="200" />
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>SKU</mat-label>
          <input matInput name="sku" [(ngModel)]="model.sku" required maxlength="50" />
        </mat-form-field>

        <div class="row">
          <mat-form-field appearance="outline">
            <mat-label>Price</mat-label>
            <input matInput type="number" step="0.01" min="0.01" name="price" [(ngModel)]="model.price" required />
          </mat-form-field>

          @if (!data.product) {
            <mat-form-field appearance="outline">
              <mat-label>Quantity</mat-label>
              <input matInput type="number" min="0" name="quantity" [(ngModel)]="model.quantity" required />
            </mat-form-field>
          }

          <mat-form-field appearance="outline">
            <mat-label>Min stock</mat-label>
            <input matInput type="number" min="0" name="minStock" [(ngModel)]="model.minStockLevel" required />
          </mat-form-field>
        </div>

        <mat-form-field appearance="outline">
          <mat-label>Category</mat-label>
          <mat-select name="category" [(ngModel)]="model.categoryId" required>
            @for (c of data.categories; track c.id) {
              <mat-option [value]="c.id">{{ c.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="ref.close()">Cancel</button>
        <button mat-flat-button type="submit" [disabled]="f.invalid || !model.categoryId">Save</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .content { display: flex; flex-direction: column; min-width: 420px; padding-top: 0.5rem; }
    .row { display: flex; gap: 0.5rem; }
    .row mat-form-field { flex: 1; }
  `]
})
export class ProductDialog {
  data = inject<ProductDialogData>(MAT_DIALOG_DATA);
  ref = inject<MatDialogRef<ProductDialog, CreateProductRequest>>(MatDialogRef);

  // Pre-filled when editing, empty when adding
  model: CreateProductRequest = this.data.product
    ? {
        name: this.data.product.name,
        sku: this.data.product.sku,
        price: this.data.product.price,
        quantity: this.data.product.quantity,
        minStockLevel: this.data.product.minStockLevel,
        categoryId: this.data.product.categoryId
      }
    : { name: '', sku: '', price: 0, quantity: 0, minStockLevel: 0, categoryId: 0 };

  submit() {
    this.ref.close({ ...this.model });
  }
}