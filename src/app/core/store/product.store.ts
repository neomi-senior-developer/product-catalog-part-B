import { Injectable, Signal, WritableSignal, computed, inject, signal } from '@angular/core';
import { MessageService } from 'primeng/api';

import { ProductsApiService } from '../services/products-api.service';
import { AppError, Category, Product } from '../models';

export type ProductSortField = 'ProductName' | 'UnitPrice' | 'UnitsInStock';

@Injectable({ providedIn: 'root' })
export class ProductStore {
  private readonly api = inject(ProductsApiService);
  private readonly messageService = inject(MessageService);

  // ─── STATE (writable signals) ───────────────────
  readonly products: WritableSignal<Product[]> = signal<Product[]>([]);
  readonly categories: WritableSignal<Category[]> = signal<Category[]>([]);
  readonly loading: WritableSignal<boolean> = signal(false);
  readonly error: WritableSignal<AppError | null> = signal<AppError | null>(null);
  readonly searchTerm: WritableSignal<string> = signal('');
  readonly selectedCategoryId: WritableSignal<number | null> = signal<number | null>(null);
  readonly sortField: WritableSignal<ProductSortField | null> = signal<ProductSortField | null>(null);
  readonly sortOrder: WritableSignal<1 | -1> = signal<1 | -1>(1);

  // ─── GETTERS (computed / derived, read-only) ────
  readonly filteredProducts: Signal<Product[]> = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const categoryId = this.selectedCategoryId();

    // AND: name-includes ∧ category match
    let result = this.products().filter((product) => {
      const matchesSearch = product.ProductName.toLowerCase().includes(term);
      const matchesCategory = categoryId === null || product.CategoryID === categoryId;
      return matchesSearch && matchesCategory;
    });

    // Optional sort, only when a sort field is set
    const field = this.sortField();
    if (field !== null) {
      const order = this.sortOrder();
      result = [...result].sort((a, b) => {
        const av = a[field];
        const bv = b[field];
        const cmp =
          typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av).localeCompare(String(bv));
        return cmp * order;
      });
    }

    return result;
  });

  readonly resultsSummary: Signal<{ shown: number; total: number }> = computed(() => ({
    shown: this.filteredProducts().length,
    total: this.products().length,
  }));

  // ─── ACTIONS (public mutators) ──────────────────
  loadProducts(): void {
    this.loading.set(true);
    this.error.set(null);
    this.api.getProducts().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: (err: AppError) => {
        this.error.set(err);
        this.loading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.message });
      },
    });
  }

  loadCategories(): void {
    this.error.set(null);
    this.api.getCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: (err: AppError) => {
        this.error.set(err);
        this.messageService.add({ severity: 'error', summary: 'Error', detail: err.message });
      },
    });
  }

  setSearchTerm(term: string): void {
    this.searchTerm.set(term);
  }

  setCategory(id: number | null): void {
    this.selectedCategoryId.set(id);
  }

  setSort(field: ProductSortField, order: 1 | -1): void {
    this.sortField.set(field);
    this.sortOrder.set(order);
  }
}
