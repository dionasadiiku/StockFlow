import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { DashboardSummary, Product } from './models';
import { Notify } from './notify.service';
import { errorMessage, saveBlob } from './util';

@Component({
  selector: 'app-dashboard',
  imports: [
    CurrencyPipe, DecimalPipe,
    MatButtonModule, MatButtonToggleModule, MatCardModule, MatIconModule, MatProgressBarModule
  ],
  template: `
    <div class="header">
      <h1>Dashboard</h1>
      <span class="spacer"></span>

      @if (auth.isAdmin()) {
        <button mat-stroked-button type="button" class="alert-btn" (click)="sendAlertNow()">
          <mat-icon>mail</mat-icon> Send low-stock alert
        </button>
      }

      <mat-button-toggle-group [value]="days()" (change)="setDays($event.value)" aria-label="Period">
        <mat-button-toggle [value]="7">7 days</mat-button-toggle>
        <mat-button-toggle [value]="30">30 days</mat-button-toggle>
        <mat-button-toggle [value]="90">90 days</mat-button-toggle>
      </mat-button-toggle-group>
    </div>

    @if (loading()) {
      <mat-progress-bar mode="indeterminate" />
    }

    @if (summary(); as s) {
      <div class="cards">
        <mat-card>
          <mat-card-content>
            <div class="label">Stock value</div>
            <div class="value">{{ s.stockValue | currency }}</div>
            <div class="hint">at selling price</div>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-content>
            <div class="label">Units in stock</div>
            <div class="value">{{ s.totalUnits | number }}</div>
            <div class="hint">{{ s.totalProducts }} products</div>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-content>
            <div class="label">Low stock</div>
            <div class="value" [class.warn]="s.lowStockCount > 0">{{ s.lowStockCount }}</div>
            <div class="hint">{{ s.outOfStockCount }} out of stock</div>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-content>
            <div class="label">Revenue</div>
            <div class="value">{{ s.revenueInPeriod | currency }}</div>
            <div class="hint">last {{ s.days }} days</div>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-content>
            <div class="label">Orders</div>
            <div class="value">{{ s.ordersInPeriod }}</div>
            <div class="hint">{{ s.cancelledInPeriod }} cancelled</div>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-content>
            <div class="label">Purchase orders</div>
            <div class="value">{{ s.pendingPurchaseOrders }}</div>
            <div class="hint">waiting for goods</div>
          </mat-card-content>
        </mat-card>
      </div>

      <div class="panels">
        <mat-card class="wide">
          <mat-card-header>
            <mat-card-title>Revenue by day</mat-card-title>
            <mat-card-subtitle>Highest day: {{ maxRevenue() | currency }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            <svg viewBox="0 0 600 220" class="chart" role="img" aria-label="Revenue by day">
              @for (b of bars(); track b.date) {
                <rect class="bar" [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h">
                  <title>{{ b.label }}</title>
                </rect>
              }
              <text x="0" y="214" font-size="10" fill="currentColor">{{ firstDate() }}</text>
              <text x="600" y="214" font-size="10" fill="currentColor" text-anchor="end">{{ lastDate() }}</text>
            </svg>
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-card-title>Top products</mat-card-title>
            <mat-card-subtitle>By units sold</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @for (p of topProducts(); track p.productId) {
              <div class="top">
                <div class="top-row">
                  <span>{{ p.productName }}</span>
                  <span>{{ p.unitsSold }} units</span>
                </div>
                <div class="track"><div class="fill" [style.width.%]="p.percent"></div></div>
              </div>
            } @empty {
              <p class="hint">No sales in this period.</p>
            }
          </mat-card-content>
        </mat-card>

        <mat-card>
          <mat-card-header>
            <mat-card-title>Running low</mat-card-title>
            <mat-card-subtitle>Products at or below their minimum</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @for (p of lowStock().slice(0, 8); track p.id) {
              <div class="low-row">
                <span>{{ p.name }}</span>
                <span class="warn">{{ p.quantity }} / min {{ p.minStockLevel }}</span>
              </div>
            } @empty {
              <p class="hint">Everything is well stocked.</p>
            }
          </mat-card-content>
        </mat-card>
      </div>

      @if (auth.isAdmin()) {
        <h2>Reports</h2>
        <div class="exports">
          <button mat-stroked-button type="button" (click)="download('products')">
            <mat-icon>download</mat-icon> Products CSV
          </button>
          <button mat-stroked-button type="button" (click)="download('orders')">
            <mat-icon>download</mat-icon> Orders CSV
          </button>
          <button mat-stroked-button type="button" (click)="download('stock-movements')">
            <mat-icon>download</mat-icon> Stock history CSV
          </button>
        </div>
      }
    }
  `,
  styles: [`
    .header { display: flex; align-items: center; }
    .spacer { flex: 1 1 auto; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem; margin: 1rem 0; }
    .label { font-size: 13px; opacity: 0.7; }
    .value { font-size: 28px; font-weight: 500; margin: 4px 0; }
    .hint { font-size: 12px; opacity: 0.7; }
    .warn { color: #b3261e; }
    .panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1rem; }
    .wide { grid-column: 1 / -1; }
    .chart { width: 100%; height: auto; margin-top: 0.5rem; }
    .bar { fill: var(--mat-sys-primary, #3f51b5); }
    .top { margin-bottom: 0.75rem; }
    .top-row { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 4px; }
    .track { height: 8px; border-radius: 4px; background: rgba(128, 128, 128, 0.2); }
    .fill { height: 100%; border-radius: 4px; background: var(--mat-sys-primary, #3f51b5); }
    .low-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid rgba(128, 128, 128, 0.2); }
    .exports { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    .alert-btn { margin-right: 1rem; }
  `]
})
export class Dashboard {
  private api = inject(ApiService);
  private notify = inject(Notify);
  auth = inject(AuthService);

  days = signal(30);
  summary = signal<DashboardSummary | null>(null);
  lowStock = signal<Product[]>([]);
  loading = signal(true);

  // The data for the revenue chart: one bar per day
  bars = computed(() => {
    const data = this.summary()?.salesByDay ?? [];
    if (data.length === 0) return [];

    const max = Math.max(...data.map(d => d.revenue), 1);
    const slot = 600 / data.length;

    return data.map((d, i) => {
      const h = (d.revenue / max) * 170;
      return {
        date: d.date,
        x: i * slot + 1,
        y: 190 - h,
        w: Math.max(slot - 2, 1),
        h,
        label: `${d.date}: ${d.revenue.toFixed(2)} (${d.orders} orders)`
      };
    });
  });

  maxRevenue = computed(() => Math.max(...(this.summary()?.salesByDay ?? []).map(d => d.revenue), 0));
  firstDate = computed(() => this.summary()?.salesByDay[0]?.date ?? '');
  lastDate = computed(() => this.summary()?.salesByDay.at(-1)?.date ?? '');

  // Top products with the width of their bar as a percentage of the best seller
  topProducts = computed(() => {
    const list = this.summary()?.topProducts ?? [];
    const max = Math.max(...list.map(p => p.unitsSold), 1);
    return list.map(p => ({ ...p, percent: (p.unitsSold / max) * 100 }));
  });

  constructor() {
    this.load();
    this.api.getLowStock().subscribe(data => this.lowStock.set(data));
  }

  load() {
    this.loading.set(true);
    this.api.getDashboard(this.days()).subscribe({
      next: data => {
        this.summary.set(data);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.notify.error(errorMessage(err, 'Could not load the dashboard.'));
      }
    });
  }

  setDays(days: number) {
    this.days.set(days);
    this.load();
  }

  download(report: 'products' | 'orders' | 'stock-movements') {
    this.api.downloadReport(report).subscribe({
      next: blob => saveBlob(blob, `${report}.csv`),
      error: err => this.notify.error(errorMessage(err, 'Could not download the report.'))
    });
  }

    sendAlertNow() {
    this.api.runLowStockCheck().subscribe({
      next: result =>
        this.notify.success(
          result.productsReported > 0
            ? `Alert sent for ${result.productsReported} product(s).`
            : 'No new low-stock products to report.'
        ),
      error: err => this.notify.error(errorMessage(err, 'Could not send the alert.'))
    });
  }
}