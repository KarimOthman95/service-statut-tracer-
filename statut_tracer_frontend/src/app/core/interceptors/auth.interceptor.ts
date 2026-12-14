import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment.prod';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.token();
  const isApiRequest = req.url.startsWith(environment.apiUrl);
  const isPublicEndpoint = req.url.includes('/public/') || req.url.includes('/auth/login') || req.url.includes('/auth/register');

  const authReq =
    token && isApiRequest && !isPublicEndpoint
      ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
      : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && !isPublicEndpoint) {
        authService.logout();
      }
      return throwError(() => error);
    })
  );
};
