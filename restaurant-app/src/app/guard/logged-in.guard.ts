import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';

import { SessionStore } from '../store/session.store';

/** Lets the worker area match, and its code load, only for an employee the backend knows as signed in. */
export const loggedInGuard: CanMatchFn = async () => {
	const toLogin = inject(Router).createUrlTree(['/login']);

	return (await inject(SessionStore).confirm()) || toLogin;
};
