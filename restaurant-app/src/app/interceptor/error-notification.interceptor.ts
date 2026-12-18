import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';

import { catchError, throwError } from 'rxjs';

import { NotificationService } from '../service/notification.service';
import { ERRORS_SHOWN_BY_PAGE, REQUEST_KIND } from './request-kind';

const LOAD_FAILED = 'Nie udało się wczytać danych. Spróbuj ponownie później.';
const ACTION_FAILED = 'Nie udało się zapisać zmian. Spróbuj ponownie.';

/**
 * Tells the user about failed requests that no page reports itself: any failed load, and a change that failed
 * on the server or the network. A change the backend rejects (4xx) is shown by its form; a 401 ends the session;
 * requests marked `errorsShownByPage()` are reported by their page.
 */
export const errorNotificationInterceptor: HttpInterceptorFn = (request, next) => {
	const notifications = inject(NotificationService);

	return next(request).pipe(
		catchError((error: unknown) => {
			const text = messageFor(request, error);

			if (text !== null) {
				console.error(error);
				notifications.show(text);
			}

			return throwError(() => error);
		}),
	);
};

function messageFor(request: HttpRequest<unknown>, error: unknown): string | null {
	if (!(error instanceof HttpErrorResponse) || error.status === 401 || request.context.get(ERRORS_SHOWN_BY_PAGE)) {
		return null;
	}

	const kind = request.context.get(REQUEST_KIND) ?? (request.method === 'GET' ? 'load' : 'action');

	if (kind === 'load') {
		return LOAD_FAILED;
	}

	return error.status === 0 || error.status >= 500 ? ACTION_FAILED : null;
}
