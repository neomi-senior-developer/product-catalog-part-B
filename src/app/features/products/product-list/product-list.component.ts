import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, Signal, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { SortEvent } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';

import { PAGE_SIZE } from '../../../core/constants/api.constants';
import { ProductSortField, ProductStore } from '../../../core/store/product.store';
import { DiscontinuedTagComponent } from '../../../shared/components/discontinued-tag/discontinued-tag.component';

interface CategoryOption {
  label: string;
  value: number | null;
}

@Component({
  selector: 'app-product-list',
  imports: [
    CurrencyPipe,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    SelectModule,
    SkeletonModule,
    TableModule,
    DiscontinuedTagComponent,
  ],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
})
export class ProductListComponent implements OnInit {
  readonly store = inject(ProductStore);

  readonly pageSize = PAGE_SIZE;

  readonly searchControl = new FormControl<string>('', { nonNullable: true });

  /** Debounced search text, mirrored into the store by the effect below. */
  private readonly debouncedSearch = toSignal(
    this.searchControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged()),
    { initialValue: '' },
  );

  /** "All Categories" (value `null`) prepended to the categories from the store. */
  readonly categoryOptions: Signal<CategoryOption[]> = computed(() => [
    { label: 'All Categories', value: null },
    ...this.store.categories().map((category) => ({
      label: category.CategoryName,
      value: category.CategoryID,
    })),
  ]);

  /** CategoryID → CategoryName, for the Category column (rows only carry the id). */
  private readonly categoryNames: Signal<Map<number, string>> = computed(
    () => new Map(this.store.categories().map((c) => [c.CategoryID, c.CategoryName])),
  );

  /** Placeholder rows for the loading skeleton. */
  readonly skeletonRows = Array.from({ length: 10 });

  constructor() {
    effect(() => this.store.setSearchTerm(this.debouncedSearch()));
  }

  ngOnInit(): void {
    this.store.loadProducts();
    this.store.loadCategories();
  }

  categoryName(categoryId: number): string {
    return this.categoryNames().get(categoryId) ?? '—';
  }

  onCategoryChange(categoryId: number | null): void {
    this.store.setCategory(categoryId);
  }

  /**
   * `[customSort]="true"` stops p-table from sorting `value` itself, so this is
   * the single place sort state changes — `filteredProducts()` applies the
   * ordering from the store, avoiding a double/conflicting sort.
   */
  onSort(event: SortEvent): void {
    if (this.isSortableField(event.field) && (event.order === 1 || event.order === -1)) {
      this.store.setSort(event.field, event.order);
    }
  }

  private isSortableField(field: string | undefined): field is ProductSortField {
    return field === 'ProductName' || field === 'UnitPrice' || field === 'UnitsInStock';
  }
}
