import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface InputData {
  title: string;
  label: string;
  type: 'text' | 'number';
  initialValue?: string | number;
}

@Component({
  selector: 'app-input-dialog',
  imports: [FormsModule, MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <mat-form-field appearance="outline" class="full">
        <mat-label>{{ data.label }}</mat-label>
        <input matInput [type]="data.type" [(ngModel)]="value" (keyup.enter)="submit()" />
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" (click)="ref.close()">Cancel</button>
      <button mat-flat-button type="button" [disabled]="!valid()" (click)="submit()">Confirm</button>
    </mat-dialog-actions>
  `,
  styles: [`.full { width: 100%; min-width: 280px; }`]
})
export class InputDialog {
  data = inject<InputData>(MAT_DIALOG_DATA);
  ref = inject<MatDialogRef<InputDialog, string | number>>(MatDialogRef);

  value: string | number | null =
    this.data.initialValue ?? (this.data.type === 'number' ? 1 : '');

  valid(): boolean {
    if (this.data.type === 'number') {
      const n = Number(this.value);
      return Number.isInteger(n) && n >= 1;
    }
    return String(this.value ?? '').trim().length > 0;
  }

  submit() {
    if (!this.valid()) return;
    this.ref.close(this.data.type === 'number' ? Number(this.value) : String(this.value).trim());
  }
}