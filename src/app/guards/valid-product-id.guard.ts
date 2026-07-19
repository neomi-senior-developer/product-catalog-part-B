import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { MessageService } from 'primeng/api';

export const validProductIdGuard: CanActivateFn = (route) => {
  const id = route.paramMap.get('id');
  const numId = Number(id);
  const isValid = id !== null && id.trim() !== '' && Number.isFinite(numId);

  if (isValid) {
    return true;
  }

  inject(MessageService).add({ severity: 'error', summary: 'Error', detail: 'Product not found' });
  return inject(Router).createUrlTree(['/products']);
};
