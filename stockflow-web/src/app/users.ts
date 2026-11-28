import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { ApiService } from './api.service';
import { AppUser, RegisterRequest } from './models';
import { Notify } from './notify.service';
import { errorMessage } from './util';

@Component({
  selector: 'app-users',
  imports: [FormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTableModule],
  template: `
    <h1>Users</h1>

    <mat-card class="card">
      <mat-card-header>
        <mat-card-title>Add user</mat-card-title>
      </mat-card-header>

      <mat-card-content>
        <form #f="ngForm" (ngSubmit)="add(f)" class="form">
          <mat-form-field appearance="outline">
            <mat-label>Full name</mat-label>
            <input matInput name="fullName" [(ngModel)]="model.fullName" required />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Email</mat-label>
            <input matInput type="email" name="email" [(ngModel)]="model.email" required />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Password</mat-label>
            <input matInput type="password" name="password" [(ngModel)]="model.password" required minlength="8" autocomplete="new-password" />
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Role</mat-label>
            <mat-select name="role" [(ngModel)]="model.role" required>
              <mat-option value="Staff">Staff</mat-option>
              <mat-option value="Admin">Admin</mat-option>
            </mat-select>
          </mat-form-field>

          <button mat-flat-button type="submit" [disabled]="f.invalid">Add user</button>
        </form>
        <p class="hint">The password needs at least 8 characters, with upper and lower case letters, a digit and a symbol.</p>
      </mat-card-content>
    </mat-card>

    <table mat-table [dataSource]="users()" class="table">
      <ng-container matColumnDef="fullName">
        <th mat-header-cell *matHeaderCellDef>Name</th>
        <td mat-cell *matCellDef="let u">{{ u.fullName }}</td>
      </ng-container>

      <ng-container matColumnDef="email">
        <th mat-header-cell *matHeaderCellDef>Email</th>
        <td mat-cell *matCellDef="let u">{{ u.email }}</td>
      </ng-container>

      <ng-container matColumnDef="roles">
        <th mat-header-cell *matHeaderCellDef>Role</th>
        <td mat-cell *matCellDef="let u">{{ u.roles.join(', ') }}</td>
      </ng-container>

      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row *matRowDef="let row; columns: columns"></tr>
    </table>
  `,
  styles: [`
    .card { margin-bottom: 1.5rem; }
    .form { display: flex; gap: 0.5rem; flex-wrap: wrap; align-items: flex-start; padding-top: 1rem; }
    .form mat-form-field { flex: 1 1 200px; }
    .hint { font-size: 12px; opacity: 0.7; margin: 0; }
    .table { width: 100%; }
  `]
})
export class Users {
  private api = inject(ApiService);
  private notify = inject(Notify);

  columns = ['fullName', 'email', 'roles'];
  users = signal<AppUser[]>([]);

  model: RegisterRequest = { fullName: '', email: '', password: '', role: 'Staff' };

  constructor() {
    this.load();
  }

  load() {
    this.api.getUsers().subscribe({
      next: data => this.users.set(data),
      error: err => this.notify.error(errorMessage(err, 'Could not load users.'))
    });
  }

  add(form: NgForm) {
    this.api.registerUser(this.model).subscribe({
      next: user => {
        this.notify.success(`User ${user.email} created`);
        this.model = { fullName: '', email: '', password: '', role: 'Staff' };
        form.resetForm(this.model);
        this.load();
      },
      error: err => this.notify.error(errorMessage(err, 'Could not create the user.'))
    });
  }
}