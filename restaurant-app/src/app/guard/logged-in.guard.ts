import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';

import { SessionService } from '../service/session.service';

/** Lets the worker area match, and its code load, only for a logged-in employee. */
export const loggedInGuard: CanMatchFn = () =>
	inject(SessionService).isLoggedIn() || inject(Router).createUrlTree(['/login']);
