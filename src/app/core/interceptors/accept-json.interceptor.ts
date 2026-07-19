import { HttpInterceptorFn } from '@angular/common/http';

export const acceptJsonInterceptor: HttpInterceptorFn = (req, next) => {
  const reqWithHeader = req.clone({
    setHeaders: { Accept: 'application/json' },
  });
  return next(reqWithHeader);
};
