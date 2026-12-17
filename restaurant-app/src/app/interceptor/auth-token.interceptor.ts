import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { API_URL } from '../service/api-url';
import { SessionService } from '../service/session.service';
import { PUBLIC_REQUEST } from './public-request';

/** Sends the session's token with every request to the backend that needs a logged-in employee. */
export const authTokenInterceptor: HttpInterceptorFn = (request, next) => {
	const token = inject(SessionService).accessToken();

	if (!request.url.startsWith(`${API_URL}/`) || request.context.get(PUBLIC_REQUEST) || token === null) {
		return next(request);
	}

	return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
