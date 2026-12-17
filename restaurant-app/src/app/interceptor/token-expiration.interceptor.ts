import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { catchError, throwError } from 'rxjs';

import { PageNavigation } from '../service/page-navigation';
import { SessionService } from '../service/session.service';
import { PUBLIC_REQUEST } from './public-request';

export const tokenExpirationInterceptor: HttpInterceptorFn = (request, next) => {
	const pageNavigation = inject(PageNavigation);
	const session = inject(SessionService);

	return next(request).pipe(
		catchError((err: HttpErrorResponse) => {
			// A 401 on a public request (a failed login) is left to the caller.
			if (err.status === 401 && !request.context.get(PUBLIC_REQUEST)) {
				session.end();
				pageNavigation.replace('/login');
			}

			return throwError(() => err);
		}),
	);
};
