import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';

import { SessionStore } from '../store/session.store';

/** Lets the worker area match, and its code load, only for a logged-in employee. */
export const loggedInGuard: CanMatchFn = () =>
	inject(SessionStore).isLoggedIn() || inject(Router).createUrlTree(['/login']);
