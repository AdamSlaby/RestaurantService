import { HttpContext, HttpContextToken } from '@angular/common/http';

/** What a request does for the user, when its HTTP method does not say it (GET loads, the others change data). */
export const REQUEST_KIND = new HttpContextToken<'load' | 'action' | null>(() => null);

/** A request that only reads data although it is not a GET (lists sent with their filters). */
export function loadRequest(context: HttpContext = new HttpContext()): HttpContext {
	return context.set(REQUEST_KIND, 'load');
}

/** A GET that changes data or whose errors its page shows itself (payment links). */
export function actionRequest(context: HttpContext = new HttpContext()): HttpContext {
	return context.set(REQUEST_KIND, 'action');
}
