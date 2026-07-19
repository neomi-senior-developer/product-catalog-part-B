import { TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { MessageService } from 'primeng/api';

import { ProductStore } from './product.store';
import { ProductsApiService } from '../services/products-api.service';
import { AppError, Category, Product, ProductDetail } from '../models';

// ─── Fixtures ───────────────────────────────────
const PRODUCTS: Product[] = [
  { ProductID: 1, ProductName: 'Green Apple', UnitPrice: 30, CategoryID: 1, UnitsInStock: 5, Discontinued: false },
  { ProductID: 2, ProductName: 'Red Apple', UnitPrice: 10, CategoryID: 2, UnitsInStock: 20, Discontinued: false },
  { ProductID: 3, ProductName: 'Banana', UnitPrice: 20, CategoryID: 1, UnitsInStock: 15, Discontinued: true },
];

const CATEGORIES: Category[] = [
  { CategoryID: 1, CategoryName: 'Fruit' },
  { CategoryID: 2, CategoryName: 'Imported' },
];

// Mutable fake so individual tests can override a method before triggering an action.
interface FakeApi {
  getProducts: () => Observable<Product[]>;
  getCategories: () => Observable<Category[]>;
  getProductById: (id: number) => Observable<ProductDetail>;
}

describe('ProductStore', () => {
  let store: ProductStore;
  let fakeApi: FakeApi;

  beforeEach(() => {
    fakeApi = {
      getProducts: () => of(PRODUCTS),
      getCategories: () => of(CATEGORIES),
      getProductById: () => throwError(() => ({ kind: 'unknown', message: 'not used' }) as AppError),
    };

    TestBed.configureTestingModule({
      providers: [ProductStore, { provide: ProductsApiService, useValue: fakeApi }, MessageService],
    });

    store = TestBed.inject(ProductStore);
  });

  /** Populate products + categories via the sync-`of()` defaults. */
  function populate(): void {
    store.loadProducts();
    store.loadCategories();
  }

  // Case 1 — search only
  it('filters by name substring, case-insensitively (search only)', () => {
    populate();
    store.setSearchTerm('APPLE');

    const ids = store.filteredProducts().map((p) => p.ProductID);
    expect(ids).toEqual([1, 2]);
  });

  // Case 2 — category only
  it('filters by CategoryID (category only)', () => {
    populate();
    store.setCategory(1);

    const ids = store.filteredProducts().map((p) => p.ProductID);
    expect(ids).toEqual([1, 3]);
  });

  // Case 3 — search AND category (intersection, the core business rule §3.2)
  it('combines search AND category as an intersection, not a union', () => {
    populate();
    store.setSearchTerm('apple');
    store.setCategory(1);

    const ids = store.filteredProducts().map((p) => p.ProductID);
    // 'apple' alone → [1, 2]; category 1 alone → [1, 3]; intersection → [1]
    expect(ids).toEqual([1]);
  });

  // Case 4 — sort applied
  it('reorders the result when a sort field/order is set', () => {
    populate();

    store.setSort('UnitPrice', 1);
    expect(store.filteredProducts().map((p) => p.ProductID)).toEqual([2, 3, 1]);

    store.setSort('UnitPrice', -1);
    expect(store.filteredProducts().map((p) => p.ProductID)).toEqual([1, 3, 2]);
  });

  // Case 5 — resultsSummary before and after filtering
  it('reports resultsSummary { shown, total } before and after filtering', () => {
    populate();
    expect(store.resultsSummary()).toEqual({ shown: 3, total: 3 });

    store.setSearchTerm('banana');
    expect(store.resultsSummary()).toEqual({ shown: 1, total: 3 });
  });

  // Case 6 — action isolation
  it('each action updates only its own signal', () => {
    store.setSearchTerm('abc');
    expect(store.searchTerm()).toBe('abc');
    expect(store.selectedCategoryId()).toBeNull();
    expect(store.sortField()).toBeNull();

    store.setCategory(2);
    expect(store.selectedCategoryId()).toBe(2);
    expect(store.searchTerm()).toBe('abc');
    expect(store.sortField()).toBeNull();

    store.setSort('UnitsInStock', -1);
    expect(store.sortField()).toBe('UnitsInStock');
    expect(store.sortOrder()).toBe(-1);
    expect(store.searchTerm()).toBe('abc');
    expect(store.selectedCategoryId()).toBe(2);
  });

  // Case 7 — loadProducts success path (loading false → true → false)
  it('loadProducts success: toggles loading, populates products, leaves error null', () => {
    const subject = new Subject<Product[]>();
    fakeApi.getProducts = () => subject.asObservable();

    expect(store.loading()).toBe(false);
    store.loadProducts();
    expect(store.loading()).toBe(true); // set before the observable emits

    subject.next(PRODUCTS);
    subject.complete();

    expect(store.loading()).toBe(false);
    expect(store.products()).toEqual(PRODUCTS);
    expect(store.error()).toBeNull();
  });

  // Case 8 — loadProducts error path (the failure-mode gap)
  it('loadProducts error: sets AppError with expected kind, resets loading, keeps products safe', () => {
    const appError: AppError = { kind: 'server', message: 'boom', status: 500 };
    fakeApi.getProducts = () => throwError(() => appError);

    store.loadProducts();

    expect(store.error()).toEqual(appError);
    expect(store.error()?.kind).toBe('server');
    expect(store.loading()).toBe(false);
    expect(store.products()).toEqual([]); // not corrupted
  });

  // Case 9 — loadCategories success and error
  it('loadCategories success: populates categories and clears any prior error', () => {
    // Seed a prior error via the error path.
    fakeApi.getCategories = () => throwError(() => ({ kind: 'network', message: 'x', status: 0 }) as AppError);
    store.loadCategories();
    expect(store.error()).not.toBeNull();

    // A subsequent successful reload must clear the stale error (symmetry with loadProducts).
    fakeApi.getCategories = () => of(CATEGORIES);
    store.loadCategories();
    expect(store.categories()).toEqual(CATEGORIES);
    expect(store.error()).toBeNull();
  });

  it('loadCategories error: sets AppError, leaves categories safe', () => {
    const appError: AppError = { kind: 'network', message: 'offline', status: 0 };
    fakeApi.getCategories = () => throwError(() => appError);

    store.loadCategories();

    expect(store.error()).toEqual(appError);
    expect(store.categories()).toEqual([]);
  });
});
