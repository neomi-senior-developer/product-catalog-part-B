import { Component, OnInit, Signal, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';

import { CellTemplateDirective } from '../../components/data-table/cell-template.directive';
import { DataTableComponent } from '../../components/data-table/data-table.component';
import { DataTableColumn, DataTableSortEvent } from '../../components/data-table/data-table.model';
import { PAGE_SIZE } from '../../constants/api.constants';
import { ProductSortField, ProductStore } from '../../store/product.store';
import { DiscontinuedTagComponent } from '../../shared/components/discontinued-tag/discontinued-tag.component';

interface CategoryOption {
  label: string;
  value: number | null;
}

@Component({
  selector: 'app-product-list',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    SelectModule,
    DataTableComponent,
    CellTemplateDirective,
    DiscontinuedTagComponent,
  ],
  templateUrl: './product-list.component.html',
  styleUrl: './product-list.component.scss',
})
export class ProductListComponent implements OnInit {
  readonly store = inject(ProductStore);
  private readonly router = inject(Router);

  readonly pageSize = PAGE_SIZE;

  readonly columns: DataTableColumn[] = [
    { key: 'ProductName', label: 'Product Name', sortable: true },
    { key: 'CategoryID', label: 'Category' },
    { key: 'UnitPrice', label: 'Price', sortable: true },
    { key: 'UnitsInStock', label: 'Stock', sortable: true },
    { key: 'ProductID', label: '' },
  ];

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
   * `app-data-table` never reorders its own `data` — this is the single place
   * sort state changes; `filteredProducts()` applies the ordering from the
   * store, avoiding a double/conflicting sort.
   */
  onSort(event: DataTableSortEvent): void {
    if (this.isSortableField(event.key)) {
      this.store.setSort(event.key, event.dir === 'asc' ? 1 : -1);
    }
  }

  get tableData(): Record<string, unknown>[] {
    return this.store.filteredProducts() as unknown as Record<string, unknown>[];
  }

  onRowClick(row: Record<string, unknown>): void {
    const productId = row['ProductID'];
    if (typeof productId === 'number') {
      this.router.navigate(['/products', productId]);
    }
  }

  private isSortableField(field: string | undefined): field is ProductSortField {
    return field === 'ProductName' || field === 'UnitPrice' || field === 'UnitsInStock';
  }
}
