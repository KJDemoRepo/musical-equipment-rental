import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { getApiErrorMessage } from './api-error-message';
import { SnackbarService } from '../shared/snackbar.service';

export const httpErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const snackbar = inject(SnackbarService);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        snackbar.showError(getApiErrorMessage(error));
      }

      return throwError(() => error);
    }),
  );
};
