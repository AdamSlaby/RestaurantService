import { HttpContext, HttpContextToken } from '@angular/common/http';

/** What a request does for the user, when its HTTP method does not say it (GET loads, the others change data). */
export const REQUEST_KIND = new HttpContextToken<'load' | 'action' | null>(() => null);

/** Marks a request whose every failure its page shows itself (actions in a dialog, which hides the rest of the page). */
export const ERRORS_SHOWN_BY_PAGE = new HttpContextToken<boolean>(() => false);

/** A request whose failures the page reports itself, so no general message is shown for it. */
export function errorsShownByPage(context: HttpContext = new HttpContext()): HttpContext {
	return context.set(ERRORS_SHOWN_BY_PAGE, true);
}

/** A request that only reads data although it is not a GET (lists sent with their filters). */
export function loadRequest(context: HttpContext = new HttpContext()): HttpContext {
	return context.set(REQUEST_KIND, 'load');
}

/** A GET that changes data or whose errors its page shows itself (payment links). */
export function actionRequest(context: HttpContext = new HttpContext()): HttpContext {
	return context.set(REQUEST_KIND, 'action');
}
