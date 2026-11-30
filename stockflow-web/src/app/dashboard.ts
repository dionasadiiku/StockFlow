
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
    CurrencyPipe,
    DecimalPipe,
    MatButtonModule,
    MatButtonToggleModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule
  ],
  template: `
    <div class="dashboard-page">

      <!-- Page heading -->
      <div class="page-header">
        <div>
          <div class="eyebrow">OVERVIEW</div>
          <h1>Dashboard</h1>
          <p class="page-subtitle">
            Monitor your inventory and business performance.
          </p>
        </div>

        <mat-button-toggle-group
          [value]="days()"
          (change)="setDays($event.value)"
          aria-label="Dashboard period"
          class="period-toggle">
          <mat-button-toggle [value]="7">7 days</mat-button-toggle>
          <mat-button-toggle [value]="30">30 days</mat-button-toggle>
          <mat-button-toggle [value]="90">90 days</mat-button-toggle>
        </mat-button-toggle-group>
      </div>

      @if (loading()) {
        <mat-progress-bar mode="indeterminate" />
      }

      @if (summary(); as s) {

        <!-- KPI cards -->
        <section class="metric-grid">

          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric-icon blue">
                <mat-icon>inventory_2</mat-icon>
              </div>
              <div class="metric-info">
                <span class="metric-label">Stock value</span>
                <div class="metric-value">{{ s.stockValue | currency }}</div>
                <span class="metric-note">At selling price</span>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric-icon violet">
                <mat-icon>category</mat-icon>
              </div>
              <div class="metric-info">
                <span class="metric-label">Total products</span>
                <div class="metric-value">{{ s.totalProducts }}</div>
                <span class="metric-note">{{ s.totalUnits | number }} units in stock</span>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric-icon orange">
                <mat-icon>warning_amber</mat-icon>
              </div>
              <div class="metric-info">
                <span class="metric-label">Low stock</span>
                <div class="metric-value" [class.warn]="s.lowStockCount > 0">
                  {{ s.lowStockCount }}
                </div>
                <span class="metric-note">{{ s.outOfStockCount }} out of stock</span>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric-icon green">
                <mat-icon>payments</mat-icon>
              </div>
              <div class="metric-info">
                <span class="metric-label">Revenue</span>
                <div class="metric-value">{{ s.revenueInPeriod | currency }}</div>
                <span class="metric-note">Last {{ s.days }} days</span>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric-icon blue">
                <mat-icon>receipt_long</mat-icon>
              </div>
              <div class="metric-info">
                <span class="metric-label">Completed orders</span>
                <div class="metric-value">{{ s.ordersInPeriod }}</div>
                <span class="metric-note">{{ s.cancelledInPeriod }} cancelled</span>
              </div>
            </mat-card-content>
          </mat-card>

          <mat-card class="metric-card">
            <mat-card-content>
              <div class="metric-icon violet">
                <mat-icon>local_shipping</mat-icon>
              </div>
              <div class="metric-info">
                <span class="metric-label">Open purchases</span>
                <div class="metric-value">{{ s.openPurchaseOrders }}</div>
                <span class="metric-note">Awaiting full delivery</span>
              </div>
            </mat-card-content>
          </mat-card>

        </section>

        <!-- Analytics -->
        <section class="section-heading">
          <div>
            <h2>Business performance</h2>
            <p>Sales and inventory insights for the selected period.</p>
          </div>
        </section>

        <section class="analytics-grid">

          <!-- Revenue chart -->
          <mat-card class="panel revenue-panel">
            <mat-card-content>
              <div class="panel-header">
                <div>
                  <h3>Revenue overview</h3>
                  <p>Daily revenue during the selected period</p>
                </div>
                <div class="panel-icon">
                  <mat-icon>trending_up</mat-icon>
                </div>
              </div>

              <div class="chart-highlight">
                <div>
                  <span class="chart-label">Total revenue</span>
                  <div class="chart-total">
                    {{ s.revenueInPeriod | currency }}
                  </div>
                </div>
                <div class="highest-day">
                  <span class="chart-label">Best day</span>
                  <strong>{{ maxRevenue() | currency }}</strong>
                </div>
              </div>

              @if (bars().length > 0) {
                <svg
                  viewBox="0 0 600 220"
                  class="chart"
                  preserveAspectRatio="none"
                  role="img"
                  aria-label="Daily revenue chart">

                  <line x1="0" y1="190" x2="600" y2="190" class="chart-axis" />

                  @for (b of bars(); track b.date) {
                    <rect
                      class="bar"
                      [attr.x]="b.x"
                      [attr.y]="b.y"
                      [attr.width]="b.w"
                      [attr.height]="b.h"
                      rx="3">
                      <title>{{ b.label }}</title>
                    </rect>
                  }

                  <text x="0" y="214" class="axis-label">{{ firstDate() }}</text>
                  <text x="600" y="214" class="axis-label" text-anchor="end">
                    {{ lastDate() }}
                  </text>
                </svg>
              } @else {
                <div class="chart-empty">
                  <mat-icon>show_chart</mat-icon>
                  <span>No sales recorded in this period.</span>
                </div>
              }
            </mat-card-content>
          </mat-card>

          <!-- Top products -->
          <mat-card class="panel">
            <mat-card-content>
              <div class="panel-header">
                <div>
                  <h3>Top products</h3>
                  <p>Best performers by units sold</p>
                </div>
                <div class="panel-icon">
                  <mat-icon>leaderboard</mat-icon>
                </div>
              </div>

              <div class="rank-list">
                @for (p of topProducts(); track p.productId; let i = $index) {
                  <div class="rank-item">
                    <div class="rank-info">
                      <div class="rank-name">
                        <span class="rank-number">{{ i + 1 }}</span>
                        <span>{{ p.productName }}</span>
                      </div>
                      <strong>{{ p.unitsSold }} units</strong>
                    </div>
                    <div class="track">
                      <div
                        class="fill"
                        [style.width.%]="p.percent">
                      </div>
                    </div>
                  </div>
                } @empty {
                  <div class="empty-state">
                    <mat-icon>inventory_2</mat-icon>
                    <p>No sales in this period.</p>
                  </div>
                }
              </div>
            </mat-card-content>
          </mat-card>

          <!-- Low stock -->
          <mat-card class="panel low-stock-panel">
            <mat-card-content>
              <div class="panel-header">
                <div>
                  <h3>Stock alerts</h3>
                  <p>Products at or below minimum stock</p>
                </div>
                <div class="panel-icon warning-icon">
                  <mat-icon>notifications_active</mat-icon>
                </div>
              </div>

              @for (p of lowStock().slice(0, 8); track p.id) {
                <div class="stock-item">
                  <div class="stock-product">
                    <span class="stock-name">{{ p.name }}</span>
                    <span class="stock-minimum">
                      Minimum: {{ p.minStockLevel }}
                    </span>
                  </div>

                  <div class="stock-quantity"
                    [class.zero-stock]="p.quantity === 0">
                    {{ p.quantity === 0 ? 'Out of stock' : p.quantity + ' left' }}
                  </div>
                </div>
              } @empty {
                <div class="empty-state">
                  <mat-icon>check_circle_outline</mat-icon>
                  <p>All products are sufficiently stocked.</p>
                </div>
              }

              @if (lowStock().length > 8) {
                <div class="more-items">
                  +{{ lowStock().length - 8 }} more products need attention
                </div>
              }
            </mat-card-content>
          </mat-card>

        </section>

        <!-- Reports -->
        @if (auth.isAdmin()) {
          <section class="reports-section">
            <div class="section-heading">
              <div>
                <h2>Reports</h2>
                <p>Export your business data for further analysis.</p>
              </div>
            </div>

            <div class="report-actions">
              <button mat-stroked-button type="button" (click)="download('products')">
                <mat-icon>download</mat-icon>
                Products CSV
              </button>

              <button mat-stroked-button type="button" (click)="download('orders')">
                <mat-icon>download</mat-icon>
                Orders CSV
              </button>

              <button mat-stroked-button type="button" (click)="download('stock-movements')">
                <mat-icon>download</mat-icon>
                Stock history CSV
              </button>
            </div>
          </section>
        }

      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      color: #1e293b;
    }

    .dashboard-page {
      display: flex;
      flex-direction: column;
      gap: 22px;
      max-width: 1600px;
      margin: 0 auto;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }

    .eyebrow {
      margin-bottom: 5px;
      color: #64748b;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 1.3px;
    }

    .page-header h1 {
      margin: 0;
      color: #172033;
      font-size: 26px;
      font-weight: 650;
      letter-spacing: -0.5px;
    }

    .page-subtitle {
      margin: 5px 0 0;
      color: #7b8798;
      font-size: 13px;
    }

    .period-toggle {
      flex-shrink: 0;
      border-radius: 9px;
      background: white;
    }

    .metric-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
    }

    .metric-card {
      border: 1px solid #e8edf3;
      border-radius: 12px;
      background: white;
      box-shadow: none;
      transition: border-color 0.2s, box-shadow 0.2s;
    }

    .metric-card:hover,
    .panel:hover {
      border-color: #d6deea;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
    }

    .metric-card mat-card-content {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 19px !important;
    }

    .metric-icon {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 44px;
      height: 44px;
      border-radius: 11px;
    }

    .metric-icon mat-icon {
      width: 22px;
      height: 22px;
      font-size: 22px;
    }

    .metric-icon.blue {
      background: #edf4ff;
      color: #4778c7;
    }

    .metric-icon.violet {
      background: #f2efff;
      color: #7864c7;
    }

    .metric-icon.orange {
      background: #fff5e9;
      color: #cb8730;
    }

    .metric-icon.green {
      background: #eaf7ef;
      color: #278653;
    }

    .metric-info {
      min-width: 0;
    }

    .metric-label {
      color: #64748b;
      font-size: 12px;
      font-weight: 500;
    }

    .metric-value {
      margin: 4px 0;
      color: #172033;
      font-size: 25px;
      font-weight: 650;
      letter-spacing: -0.7px;
      overflow-wrap: anywhere;
    }

    .metric-note {
      color: #94a3b8;
      font-size: 11px;
    }

    .warn {
      color: #c27828;
    }

    .section-heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .section-heading h2 {
      margin: 0;
      color: #172033;
      font-size: 17px;
      font-weight: 650;
    }

    .section-heading p {
      margin: 5px 0 0;
      color: #8490a0;
      font-size: 12px;
    }

    .analytics-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.5fr) minmax(280px, 1fr);
      gap: 15px;
      align-items: stretch;
    }

    .panel {
      min-width: 0;
      border: 1px solid #e8edf3;
      border-radius: 12px;
      background: white;
      box-shadow: none;
      transition: border-color 0.2s, box-shadow 0.2s;
    }

    .panel mat-card-content {
      padding: 20px !important;
    }

    .revenue-panel {
      grid-row: span 2;
    }

    .panel-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 20px;
    }

    .panel-header h3 {
      margin: 0;
      color: #243047;
      font-size: 14px;
      font-weight: 650;
    }

    .panel-header p {
      margin: 5px 0 0;
      color: #94a3b8;
      font-size: 11px;
    }

    .panel-icon {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 9px;
      background: #edf4ff;
      color: #4778c7;
    }

    .warning-icon {
      background: #fff5e9;
      color: #cb8730;
    }

    .chart-highlight {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 12px;
      margin-bottom: 12px;
    }

    .chart-label {
      display: block;
      margin-bottom: 5px;
      color: #94a3b8;
      font-size: 11px;
    }

    .chart-total {
      color: #172033;
      font-size: 25px;
      font-weight: 650;
    }

    .highest-day {
      text-align: right;
    }

    .highest-day strong {
      color: #475569;
      font-size: 13px;
    }

    .chart {
      display: block;
      width: 100%;
      height: auto;
      min-height: 190px;
      margin-top: 10px;
      overflow: visible;
    }

    .chart-axis {
      stroke: #e8edf3;
      stroke-width: 1;
    }

    .axis-label {
      fill: #94a3b8;
      font-size: 10px;
    }

    .bar {
      fill: #6b8ed2;
      opacity: 0.85;
      transition: opacity 0.2s;
    }

    .bar:hover {
      opacity: 1;
    }

    .chart-empty,
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 120px;
      color: #94a3b8;
      font-size: 12px;
      text-align: center;
    }

    .chart-empty mat-icon,
    .empty-state mat-icon {
      color: #b7c2d0;
    }

    .rank-list {
      display: flex;
      flex-direction: column;
      gap: 17px;
    }

    .rank-item {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .rank-info {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 12px;
    }

    .rank-name {
      display: flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
      color: #475569;
    }

    .rank-name > span:last-child {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .rank-number {
      display: grid;
      place-items: center;
      width: 23px;
      height: 23px;
      flex-shrink: 0;
      border-radius: 7px;
      background: #f1f5f9;
      color: #64748b;
      font-size: 10px;
      font-weight: 650;
    }

    .rank-info strong {
      flex-shrink: 0;
      color: #334155;
      font-size: 11px;
    }

    .track {
      height: 7px;
      overflow: hidden;
      border-radius: 10px;
      background: #edf1f6;
    }

    .fill {
      height: 100%;
      border-radius: 10px;
      background: #718fce;
      transition: width 0.3s ease;
    }

    .stock-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 11px 0;
      border-bottom: 1px solid #f0f2f5;
    }

    .stock-item:last-of-type {
      border-bottom: none;
    }

    .stock-product {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .stock-name {
      color: #334155;
      font-size: 12px;
      font-weight: 550;
      overflow-wrap: anywhere;
    }

    .stock-minimum {
      color: #94a3b8;
      font-size: 10px;
    }

    .stock-quantity {
      flex-shrink: 0;
      padding: 5px 9px;
      border-radius: 20px;
      background: #fff5e9;
      color: #bd7626;
      font-size: 10px;
      font-weight: 600;
    }

    .stock-quantity.zero-stock {
      background: #fff0ef;
      color: #b94a44;
    }

    .more-items {
      padding-top: 10px;
      color: #64748b;
      font-size: 11px;
    }

    .reports-section {
      padding-top: 5px;
    }

    .report-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 9px;
      margin-top: 14px;
    }

    .report-actions button {
      border-color: #dce3ec;
      border-radius: 8px;
      color: #475569;
      font-size: 12px;
    }

    @media (max-width: 1050px) {
      .metric-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .analytics-grid {
        grid-template-columns: 1fr;
      }

      .revenue-panel {
        grid-row: auto;
      }
    }

    @media (max-width: 650px) {
      .page-header {
        align-items: flex-start;
        flex-direction: column;
      }

      .metric-grid {
        grid-template-columns: 1fr;
      }

      .period-toggle {
        width: 100%;
      }

      .period-toggle mat-button-toggle {
        flex: 1;
      }
    }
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

  // One revenue bar per day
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

  maxRevenue = computed(() =>
    Math.max(...(this.summary()?.salesByDay ?? []).map(d => d.revenue), 0)
  );

  firstDate = computed(() =>
    this.summary()?.salesByDay[0]?.date ?? ''
  );

  lastDate = computed(() =>
    this.summary()?.salesByDay.at(-1)?.date ?? ''
  );

  topProducts = computed(() => {
    const list = this.summary()?.topProducts ?? [];
    const max = Math.max(...list.map(p => p.unitsSold), 1);

    return list.map(p => ({
      ...p,
      percent: (p.unitsSold / max) * 100
    }));
  });

  constructor() {
    this.load();

    this.api.getLowStock().subscribe({
      next: data => this.lowStock.set(data),
      error: err => this.notify.error(
        errorMessage(err, 'Could not load low-stock products.')
      )
    });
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
        this.notify.error(
          errorMessage(err, 'Could not load the dashboard.')
        );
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
      error: err => this.notify.error(
        errorMessage(err, 'Could not download the report.')
      )
    });
  }
}
