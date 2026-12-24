import { HttpContext, HttpContextToken } from '@angular/common/http';

/** Marks a request the backend answers without a logged-in employee. */
export const PUBLIC_REQUEST = new HttpContextToken<boolean>(() => false);

/** The context of a public request: a 401 on it does not end the session. */
export function publicRequest(): HttpContext {
	return new HttpContext().set(PUBLIC_REQUEST, true);
}
