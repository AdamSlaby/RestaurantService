import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';

import { catchError, throwError } from 'rxjs';

import { SessionService } from '../service/session.service';
import { PUBLIC_REQUEST } from './public-request';

export const tokenExpirationInterceptor: HttpInterceptorFn = (request, next) => {
	const router = inject(Router);
	const session = inject(SessionService);

	return next(request).pipe(
		catchError((err: HttpErrorResponse) => {
			// A 401 on a public request (a failed login) is left to the caller.
			if (err.status === 401 && !request.context.get(PUBLIC_REQUEST)) {
				session.end();
				void router.navigateByUrl('/login', { replaceUrl: true });
			}

			return throwError(() => err);
		}),
	);
};
