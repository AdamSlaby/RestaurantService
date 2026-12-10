import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor, HttpErrorResponse
} from '@angular/common/http';
import {catchError, Observable, throwError} from 'rxjs';
import {PageNavigation} from "../service/page-navigation";

@Injectable()
export class TokenExpirationInterceptor implements HttpInterceptor {

  constructor(private pageNavigation: PageNavigation) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError(
        (err: HttpErrorResponse) => {
          // Only a request sent with a token can mean an expired session. A 401 on a
          // request without one (a failed login) is left to the caller.
          if (err.status === 401 && request.headers.has('Authorization')) {
            localStorage.clear();
            this.pageNavigation.replace('/login');
            return throwError(err);
          } else
            return throwError(err);
        }
      )
    );
  }
}
