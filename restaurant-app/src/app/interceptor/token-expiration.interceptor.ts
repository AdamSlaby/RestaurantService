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
          if (err.status === 401) {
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
