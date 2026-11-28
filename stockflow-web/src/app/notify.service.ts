import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class Notify {
  private snack = inject(MatSnackBar);

  success(message: string) {
    this.snack.open(message, 'OK', { duration: 3000 });
  }

  error(message: string) {
    this.snack.open(message, 'Dismiss', { duration: 6000 });
  }
}