import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe, PercentPipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';

import { ProductService } from '../../services/product.service';
import { AppError, ProductDetail } from '../../models';
import { DiscontinuedTagComponent } from '../../shared/components/discontinued-tag/discontinued-tag.component';

@Component({
  selector: 'app-product-detail',
  imports: [
    CurrencyPipe,
    PercentPipe,
    RouterLink,
    ButtonModule,
    CardModule,
    MessageModule,
    SkeletonModule,
    TableModule,
    DiscontinuedTagComponent,
  ],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss',
})
export class ProductDetailComponent {
  /** Route param, bound by `withComponentInputBinding()` (see app.config.ts). */
  readonly id = input<string>();

  readonly product = signal<ProductDetail | null>(null);
  readonly loading = signal(false);
  readonly error = signal<AppError | null>(null);

  private readonly api = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly messageService = inject(MessageService);

  constructor() {
    effect(() => {
      const rawId = this.id();
      const numId = Number(rawId);

      this.product.set(null);
      this.error.set(null);
      this.loading.set(true);

      this.api
        .getProductById(numId)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (product) => {
            // Ignore a response that arrived after the route moved to another id.
            if (this.id() !== rawId) {
              return;
            }
            this.product.set(product);
            this.loading.set(false);
          },
          error: (err: AppError) => {
            if (this.id() !== rawId) {
              return;
            }
            this.error.set(err);
            this.loading.set(false);
            this.messageService.add({ severity: 'error', summary: 'Error', detail: err.message });
          },
        });
    });
  }
}
