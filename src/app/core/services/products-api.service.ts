import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, catchError, expand, map, reduce, throwError } from 'rxjs';

import {
  API_BASE_URL,
  CATEGORY_SELECT_FIELDS,
  PRODUCT_SELECT_FIELDS,
} from '../constants/api.constants';
import { AppError, Category, ODataResponse, Product, ProductDetail } from '../models';

@Injectable({ providedIn: 'root' })
export class ProductsApiService {
  private readonly http = inject(HttpClient);

  getProducts(): Observable<Product[]> {
    const params = new HttpParams()
      .set('$select', PRODUCT_SELECT_FIELDS)
      .set('$orderby', 'ProductName');

    // Northwind applies server-driven paging (20 per response) and ignores `$top`,
    // so every page must be followed to build the complete catalogue.
    return this.http
      .get<ODataResponse<Product>>(`${API_BASE_URL}Products`, { params })
      .pipe(
        expand((response) => {
          const nextLink = response['@odata.nextLink'];
          // The nextLink already carries $select/$orderby/$skiptoken — send it as-is.
          return nextLink
            ? this.http.get<ODataResponse<Product>>(this.toAbsoluteUrl(nextLink))
            : EMPTY;
        }),
        reduce<ODataResponse<Product>, Product[]>(
          (all, response) => [...all, ...response.value],
          [],
        ),
        catchError((err: HttpErrorResponse) => throwError(() => this.toAppError(err))),
      );
  }

  getCategories(): Observable<Category[]> {
    const params = new HttpParams().set('$select', CATEGORY_SELECT_FIELDS);

    return this.http
      .get<ODataResponse<Category>>(`${API_BASE_URL}Categories`, { params })
      .pipe(
        map((response) => response.value),
        catchError((err: HttpErrorResponse) => throwError(() => this.toAppError(err))),
      );
  }

  getProductById(id: number): Observable<ProductDetail> {
    const params = new HttpParams().set('$expand', 'Category,Order_Details');

    return this.http
      .get<ProductDetail>(`${API_BASE_URL}Products(${id})`, { params })
      .pipe(catchError((err: HttpErrorResponse) => throwError(() => this.toAppError(err))));
  }

  /** OData may return `@odata.nextLink` relative to the service root. */
  private toAbsoluteUrl(nextLink: string): string {
    return /^https?:\/\//i.test(nextLink) ? nextLink : `${API_BASE_URL}${nextLink}`;
  }

  private toAppError(err: HttpErrorResponse): AppError {
    if (err.status === 0) {
      return { kind: 'network', message: 'Unable to reach the server. Please try again.', status: err.status };
    }
    if (err.status === 404) {
      return { kind: 'not-found', message: 'Product not found.', status: err.status };
    }
    if (err.status >= 400 && err.status < 600) {
      return { kind: 'server', message: 'The server encountered an error. Please try again.', status: err.status };
    }
    return { kind: 'unknown', message: 'An unexpected error occurred.', status: err.status };
  }
}
