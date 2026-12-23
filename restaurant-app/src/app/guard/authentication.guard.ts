import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionStore } from '../store/session.store';

export const authenticationGuard: CanActivateFn = (route) => {
	const session = inject(SessionStore);
	const toLogin = inject(Router).createUrlTree(['/login']);

	if (session.isLoggedIn()) {
		const roles: unknown = route.data?.['role'];

		if (!Array.isArray(roles) || !roles.includes(session.role())) {
			return toLogin;
		} else {
			return true;
		}
	} else {
		return toLogin;
	}
};
