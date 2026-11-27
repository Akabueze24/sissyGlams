import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse,
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { AuthService } from '../services/auth-service/auth.service';
import { environment } from 'src/environments/environment';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService) {}

  intercept(
    req: HttpRequest<unknown>,
    next: HttpHandler,
  ): Observable<HttpEvent<unknown>> {
    const token = this.authService.getToken();

    const authReq = token
      ? req.clone({
          setHeaders: { Authorization: `Bearer ${token}` },
        })
      : req;

    return next.handle(authReq).pipe(
      catchError((err: unknown) => {
        if (err instanceof HttpErrorResponse && err.status === 401) {
          // Only for our API, and not for public auth calls
          if (this.shouldClearSession(authReq.url)) {
            this.authService.handleSessionExpired();
          }
        }
        return throwError(() => err);
      }),
    );
  }

  /**
   * Don't treat failed login / register / forgot as "session expired".
   * Those can also return 401 and must not wipe or reopen loops wrongly.
   */
  private shouldClearSession(url: string): boolean {
    if (!url.startsWith(environment.apiUrl)) {
      return false;
    }

    const publicAuthPaths = [
      '/auth/login',
      '/auth/register',
      '/auth/verify-email',
      '/auth/resend-verification',
      '/auth/forgot-password',
      '/auth/reset-password',
    ];

    return !publicAuthPaths.some((path) => url.includes(path));
  }
}