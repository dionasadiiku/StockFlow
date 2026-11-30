
import { Component, computed, effect, inject, signal, viewChild } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { ConfirmDialog } from './confirm-dialog';
import { InputDialog } from './input-dialog';
import { Category, CreateProductRequest, Product, UpdateProductRequest } from './models';
import { Notify } from './notify.service';
import { ProductDialog } from './product-dialog';
import { errorMessage } from './util';

@Component({
  selector: 'app-products',
  imports: [
    CurrencyPipe,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatSlideToggleModule,
    MatSortModule,
    MatTableModule,
    MatTooltipModule
  ],
  template: `
    <div class="header">
      <h1>Inventory</h1>
      <span class="spacer"></span>

      @if (auth.isAdmin()) {
        <button
          mat-stroked-button
          type="button"
          [matMenuTriggerFor]="categoryMenu">
          <mat-icon>category</mat-icon>
          Manage Categories
          <mat-icon>arrow_drop_down</mat-icon>
        </button>

        <mat-menu #categoryMenu="matMenu">
          @if (categories().length > 0) {
            @for (category of categories(); track category.id) {
              <button
                mat-menu-item
                [matMenuTriggerFor]="categoryActions">
                <span>{{ category.name }}</span>
                <mat-icon>edit</mat-icon>
              </button>

              <mat-menu #categoryActions="matMenu">
                <button
                  mat-menu-item
                  (click)="editCategory(category)">
                  <mat-icon>edit</mat-icon>
                  <span>Edit name</span>
                </button>

                <button
                  mat-menu-item
                  (click)="removeCategory(category)">
                  <mat-icon>delete</mat-icon>
                  <span>Delete category</span>
                </button>
              </mat-menu>
            }
          } @else {
            <button mat-menu-item disabled>
              No categories yet
            </button>
          }

          <button
            mat-menu-item
            (click)="addCategory()">
            <mat-icon>add</mat-icon>
            <span>Add category</span>
          </button>
        </mat-menu>

        <button mat-flat-button type="button" (click)="openCreate()">
          <mat-icon>add</mat-icon>
          Add product
        </button>
      }
    </div>

    <div class="filters">
      <mat-form-field appearance="outline" class="search">
        <mat-label>Search</mat-label>
        <input
          matInput
          placeholder="Name, SKU or category"
          [ngModel]="search"
          (ngModelChange)="search = $event; applyFilter()" />
        <mat-icon matSuffix>search</mat-icon>
      </mat-form-field>

      <mat-slide-toggle
        [ngModel]="lowOnly"
        (ngModelChange)="lowOnly = $event; applyFilter()">
        Low stock only
      </mat-slide-toggle>
    </div>

    @if (loading()) {
      <mat-progress-bar mode="indeterminate" />
    }

    @if (loadError()) {
      <p class="error">{{ loadError() }}</p>
    }

    <table mat-table [dataSource]="dataSource" matSort class="table">
      <ng-container matColumnDef="name">
        <th mat-header-cell *matHeaderCellDef mat-sort-header>Name</th>
        <td mat-cell *matCellDef="let p">{{ p.name }}</td>
      </ng-container>

      <ng-container matColumnDef="sku">
        <th mat-header-cell *matHeaderCellDef mat-sort-header>SKU</th>
        <td mat-cell *matCellDef="let p">{{ p.sku }}</td>
      </ng-container>

      <ng-container matColumnDef="categoryName">
        <th mat-header-cell *matHeaderCellDef mat-sort-header>Category</th>
        <td mat-cell *matCellDef="let p">{{ p.categoryName }}</td>
      </ng-container>

      <ng-container matColumnDef="price">
        <th mat-header-cell *matHeaderCellDef mat-sort-header>Price</th>
        <td mat-cell *matCellDef="let p">{{ p.price | currency }}</td>
      </ng-container>

      <ng-container matColumnDef="quantity">
        <th mat-header-cell *matHeaderCellDef mat-sort-header>Stock</th>
        <td mat-cell *matCellDef="let p">{{ p.quantity }}</td>
      </ng-container>

      <ng-container matColumnDef="status">
        <th mat-header-cell *matHeaderCellDef>Status</th>
        <td mat-cell *matCellDef="let p">
          <span class="badge" [class.low]="p.isLowStock">
            {{ p.isLowStock ? 'Low stock' : 'OK' }}
          </span>
        </td>
      </ng-container>

      <ng-container matColumnDef="actions">
        <th mat-header-cell *matHeaderCellDef></th>
        <td mat-cell *matCellDef="let p" class="actions">
          <button
            mat-icon-button
            type="button"
            matTooltip="Restock"
            (click)="restock(p)">
            <mat-icon>add_box</mat-icon>
          </button>

          <button
            mat-icon-button
            type="button"
            matTooltip="Edit"
            (click)="openEdit(p)">
            <mat-icon>edit</mat-icon>
          </button>

          <button
            mat-icon-button
            type="button"
            matTooltip="Delete"
            (click)="remove(p)">
            <mat-icon>delete</mat-icon>
          </button>
        </td>
      </ng-container>

      <tr mat-header-row *matHeaderRowDef="columns()"></tr>

      <tr
        mat-row
        *matRowDef="let row; columns: columns()"
        [class.low-row]="row.isLowStock">
      </tr>

      <tr class="mat-row" *matNoDataRow>
        <td class="empty" [attr.colspan]="columns().length">
          No products found.
        </td>
      </tr>
    </table>

    <mat-paginator
      [pageSizeOptions]="[5, 10, 25]"
      [pageSize]="10"
      showFirstLastButtons />
  `,
  styles: [`
    .header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .spacer {
      flex: 1 1 auto;
    }

    .filters {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      margin-top: 0.5rem;
    }

    .search {
      width: 320px;
    }

    .table {
      width: 100%;
    }

    .empty {
      padding: 1rem;
      text-align: center;
    }

    .actions {
      white-space: nowrap;
      text-align: right;
    }

    .badge {
      padding: 2px 10px;
      border-radius: 12px;
      font-size: 12px;
      background: #e6f4ea;
      color: #137333;
    }

    .badge.low {
      background: #fff3cd;
      color: #8a6d00;
    }

    .low-row {
      background: rgba(255, 193, 7, 0.08);
    }

    .error {
      color: #b00020;
    }
  `]
})
export class Products {
  private api = inject(ApiService);
  private dialog = inject(MatDialog);
  private notify = inject(Notify);

  auth = inject(AuthService);

  dataSource = new MatTableDataSource<Product>([]);
  categories = signal<Category[]>([]);
  loading = signal(true);
  loadError = signal<string | null>(null);

  search = '';
  lowOnly = false;

  private sort = viewChild(MatSort);
  private paginator = viewChild(MatPaginator);

  columns = computed(() => {
    const base = [
      'name',
      'sku',
      'categoryName',
      'price',
      'quantity',
      'status'
    ];

    return this.auth.isAdmin() ? [...base, 'actions'] : base;
  });

  constructor() {
    this.dataSource.filterPredicate = (p, filter) => {
      const f = JSON.parse(filter) as {
        text: string;
        low: boolean;
      };

      const matchesText = [p.name, p.sku, p.categoryName ?? '']
        .some(value => value.toLowerCase().includes(f.text));

      return matchesText && (!f.low || p.isLowStock);
    };

    effect(() => {
      this.dataSource.sort = this.sort() ?? null;
      this.dataSource.paginator = this.paginator() ?? null;
    });

    this.load();
    this.loadCategories();
  }

  applyFilter() {
    this.dataSource.filter = JSON.stringify({
      text: this.search.trim().toLowerCase(),
      low: this.lowOnly
    });
  }

  load() {
    this.loading.set(true);

    this.api.getProducts().subscribe({
      next: data => {
        this.dataSource.data = data;
        this.loadError.set(null);
        this.loading.set(false);
      },
      error: err => {
        this.loadError.set(
          errorMessage(err, 'Could not load products.')
        );
        this.loading.set(false);
      }
    });
  }

  loadCategories() {
    this.api.getCategories().subscribe({
      next: data => this.categories.set(data),
      error: err => this.notify.error(
        errorMessage(err, 'Could not load categories.')
      )
    });
  }

  openCreate() {
    this.dialog
      .open(ProductDialog, {
        width: '520px',
        data: {
          categories: this.categories(),
          product: null
        }
      })
      .afterClosed()
      .subscribe((result?: CreateProductRequest) => {
        if (!result) return;

        this.api.createProduct(result).subscribe({
          next: p => {
            this.notify.success(`Added "${p.name}"`);
            this.load();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not add the product.')
          )
        });
      });
  }

  openEdit(p: Product) {
    this.dialog
      .open(ProductDialog, {
        width: '520px',
        data: {
          categories: this.categories(),
          product: p
        }
      })
      .afterClosed()
      .subscribe((result?: CreateProductRequest) => {
        if (!result) return;

        const update: UpdateProductRequest = {
          name: result.name,
          sku: result.sku,
          price: result.price,
          minStockLevel: result.minStockLevel,
          categoryId: result.categoryId
        };

        this.api.updateProduct(p.id, update).subscribe({
          next: () => {
            this.notify.success(`Updated "${result.name}"`);
            this.load();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not update the product.')
          )
        });
      });
  }

  editCategory(category: Category) {
    this.dialog
      .open(InputDialog, {
        width: '360px',
        data: {
          title: 'Edit category',
          label: 'Category name',
          type: 'text',
          initialValue: category.name
        }
      })
      .afterClosed()
      .subscribe((name?: string | number) => {
        if (name === undefined || name === null) return;

        const updatedName = String(name).trim();

        if (!updatedName || updatedName === category.name) return;

        this.api.updateCategory(category.id, updatedName).subscribe({
          next: updated => {
            this.notify.success(`Category "${updated.name}" updated`);
            this.loadCategories();
            this.load();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not update the category.')
          )
        });
      });
  }

  removeCategory(category: Category) {
    this.dialog
      .open(ConfirmDialog, {
        width: '400px',
        data: {
          title: 'Delete category',
          message: `Delete "${category.name}"? Only categories without assigned products can be deleted.`,
          confirmText: 'Delete'
        }
      })
      .afterClosed()
      .subscribe((confirmed?: boolean) => {
        if (!confirmed) return;

        this.api.deleteCategory(category.id).subscribe({
          next: () => {
            this.notify.success(`Category "${category.name}" deleted`);
            this.loadCategories();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not delete the category.')
          )
        });
      });
  }

  restock(p: Product) {
    this.dialog
      .open(InputDialog, {
        width: '360px',
        data: {
          title: `Restock ${p.name}`,
          label: 'Units to add',
          type: 'number'
        }
      })
      .afterClosed()
      .subscribe((amount?: string | number) => {
        if (!amount) return;

        this.api.restock(p.id, Number(amount)).subscribe({
          next: () => {
            this.notify.success(`Added ${amount} units to "${p.name}"`);
            this.load();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not restock.')
          )
        });
      });
  }

  remove(p: Product) {
    this.dialog
      .open(ConfirmDialog, {
        width: '400px',
        data: {
          title: 'Delete product',
          message: `Delete "${p.name}"? This cannot be undone.`,
          confirmText: 'Delete'
        }
      })
      .afterClosed()
      .subscribe((confirmed?: boolean) => {
        if (!confirmed) return;

        this.api.deleteProduct(p.id).subscribe({
          next: () => {
            this.notify.success(`Deleted "${p.name}"`);
            this.load();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not delete the product.')
          )
        });
      });
  }

  addCategory() {
    this.dialog
      .open(InputDialog, {
        width: '360px',
        data: {
          title: 'New category',
          label: 'Category name',
          type: 'text'
        }
      })
      .afterClosed()
      .subscribe((name?: string | number) => {
        if (!name) return;

        this.api.createCategory(String(name)).subscribe({
          next: c => {
            this.notify.success(`Category "${c.name}" created`);
            this.loadCategories();
          },
          error: err => this.notify.error(
            errorMessage(err, 'Could not create the category.')
          )
        });
      });
  }
}
