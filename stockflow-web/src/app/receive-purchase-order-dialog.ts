
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { PurchaseOrder } from './models';

interface ReceiveLine {
  id: number;
  productName: string;
  quantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  quantityToReceive: number;
}

@Component({
  selector: 'app-receive-purchase-order-dialog',
  standalone: true,
  imports: [
    FormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule
  ],
  template: `
    <h2 mat-dialog-title>Receive goods - Order #{{ data.id }}</h2>

    <form (ngSubmit)="submit()">
      <mat-dialog-content class="content">
        <p class="description">
          Enter the quantity received from the supplier in this delivery.
          Leave 0 for products that have not arrived.
        </p>

        @for (line of lines; track line.id) {
          <div class="item-row">
            <div class="item-info">
              <strong>{{ line.productName }}</strong>
              <span>Ordered: {{ line.quantity }}</span>
              <span>Already received: {{ line.receivedQuantity }}</span>
              <span class="remaining">
                Remaining: {{ line.remainingQuantity }}
              </span>
            </div>

            <mat-form-field appearance="outline" class="quantity-field">
              <mat-label>Received now</mat-label>
              <input
                matInput
                type="number"
                [name]="'quantity-' + line.id"
                [(ngModel)]="line.quantityToReceive"
                [ngModelOptions]="{ standalone: true }"
                min="0"
                [max]="line.remainingQuantity"
                step="1"
              />
            </mat-form-field>
          </div>
        }
      </mat-dialog-content>

      <mat-dialog-actions align="end">
        <button mat-button type="button" (click)="ref.close()">
          Cancel
        </button>

        <button
          mat-flat-button
          type="submit"
          [disabled]="!canSubmit()">
          Confirm receipt
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: [`
    .content {
      min-width: 420px;
    }

    .description {
      color: #64748b;
      font-size: 13px;
      line-height: 1.5;
      margin-bottom: 18px;
    }

    .item-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding: 14px 0 4px;
      border-bottom: 1px solid #e2e8f0;
    }

    .item-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 12px;
      color: #64748b;
    }

    .item-info strong {
      color: #1e293b;
      font-size: 14px;
    }

    .remaining {
      color: #b7791f;
      font-weight: 600;
    }

    .quantity-field {
      width: 140px;
      flex-shrink: 0;
    }

    @media (max-width: 500px) {
      .content {
        min-width: 0;
      }

      .item-row {
        gap: 8px;
      }

      .quantity-field {
        width: 115px;
      }
    }
  `]
})
export class ReceivePurchaseOrderDialog {
  data = inject<PurchaseOrder>(MAT_DIALOG_DATA);

  ref = inject<
    MatDialogRef<
      ReceivePurchaseOrderDialog,
      { purchaseOrderItemId: number; quantity: number }[]
    >
  >(MatDialogRef);

  lines: ReceiveLine[] = this.data.items.map(item => ({
    id: item.id,
    productName: item.productName,
    quantity: item.quantity,
    receivedQuantity: item.receivedQuantity,
    remainingQuantity: item.remainingQuantity,
    quantityToReceive: 0
  }));

  canSubmit(): boolean {
    const selected = this.lines.filter(
      line => Number(line.quantityToReceive) > 0
    );

    return selected.length > 0 && selected.every(line =>
      Number.isInteger(Number(line.quantityToReceive)) &&
      Number(line.quantityToReceive) <= line.remainingQuantity
    );
  }

  submit() {
    if (!this.canSubmit()) return;

    const items = this.lines
      .filter(line => Number(line.quantityToReceive) > 0)
      .map(line => ({
        purchaseOrderItemId: line.id,
        quantity: Number(line.quantityToReceive)
      }));

    this.ref.close(items);
  }
}
