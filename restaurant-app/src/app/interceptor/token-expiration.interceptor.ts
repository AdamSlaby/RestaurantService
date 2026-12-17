import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { catchError, throwError } from 'rxjs';

import { PageNavigation } from '../service/page-navigation';

export const tokenExpirationInterceptor: HttpInterceptorFn = (request, next) => {
	const pageNavigation = inject(PageNavigation);

	return next(request).pipe(
		catchError((err: HttpErrorResponse) => {
			// Only a request sent with a token can mean an expired session. A 401 on a
			// request without one (a failed login) is left to the caller.
			if (err.status === 401 && request.headers.has('Authorization')) {
				localStorage.clear();
				pageNavigation.replace('/login');
			}

			return throwError(() => err);
		}),
	);
};
