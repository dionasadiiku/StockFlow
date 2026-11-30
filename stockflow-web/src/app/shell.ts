import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { AuthService } from './auth.service';
import { AssistantWidget } from './assistant-widget';

const THEME_KEY = 'stockflow.theme';

@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet, RouterLink, RouterLinkActive,
    MatButtonModule, MatIconModule, MatListModule, MatSidenavModule, MatToolbarModule, AssistantWidget
  ],
  template: `
    <mat-sidenav-container class="container">
      <mat-sidenav mode="side" opened class="sidenav">
        <mat-toolbar>StockFlow</mat-toolbar>

        <mat-nav-list>
          <a mat-list-item routerLink="/products" routerLinkActive #r1="routerLinkActive" [activated]="r1.isActive">
            <mat-icon matListItemIcon>inventory_2</mat-icon>
            <span matListItemTitle>Inventory</span>
          </a>

          <a mat-list-item routerLink="/orders" routerLinkActive #r2="routerLinkActive" [activated]="r2.isActive">
            <mat-icon matListItemIcon>receipt_long</mat-icon>
            <span matListItemTitle>Orders</span>
          </a>

          <a mat-list-item routerLink="/history" routerLinkActive #r3="routerLinkActive" [activated]="r3.isActive">
            <mat-icon matListItemIcon>history</mat-icon>
            <span matListItemTitle>Stock history</span>
          </a>

          @if (auth.isAdmin()) {
            <a mat-list-item routerLink="/suppliers" routerLinkActive #r4="routerLinkActive" [activated]="r4.isActive">
              <mat-icon matListItemIcon>local_shipping</mat-icon>
              <span matListItemTitle>Suppliers</span>
            </a>

            <a mat-list-item routerLink="/purchases" routerLinkActive #r5="routerLinkActive" [activated]="r5.isActive">
              <mat-icon matListItemIcon>shopping_cart</mat-icon>
              <span matListItemTitle>Purchase orders</span>
            </a>

            <a mat-list-item routerLink="/users" routerLinkActive #r6="routerLinkActive" [activated]="r6.isActive">
              <mat-icon matListItemIcon>group</mat-icon>
              <span matListItemTitle>Users</span>
            </a>
          }
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar class="topbar">
          <span class="spacer"></span>
          <span>{{ auth.fullName() }} ({{ auth.roleLabel() }})</span>

          <button mat-icon-button type="button" (click)="toggleTheme()" aria-label="Toggle dark mode">
            <mat-icon>{{ dark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
          </button>

          <button mat-button type="button" (click)="auth.logout()">
            <mat-icon>logout</mat-icon>
            Logout
          </button>
        </mat-toolbar>

        <div class="content">
          <router-outlet />
        </div>
        <app-assistant-widget />
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .container { height: 100vh; }
    .sidenav { width: 240px; }
    .topbar { display: flex; gap: 0.75rem; }
    .spacer { flex: 1 1 auto; }
    .content { padding: 1rem 1.5rem; }
  `]
})
export class Shell {
  auth = inject(AuthService);
  dark = signal(localStorage.getItem(THEME_KEY) === 'dark');

  constructor() {
    // Apply and remember the theme whenever it changes
    effect(() => {
      const isDark = this.dark();

      document.documentElement.classList.toggle('dark-theme', isDark);

      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    });
  }

  toggleTheme() {
    this.dark.update(v => !v);
  }
}