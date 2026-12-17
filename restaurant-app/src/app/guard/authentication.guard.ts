import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionService } from '../service/session.service';

export const authenticationGuard: CanActivateFn = (route) => {
	const session = inject(SessionService);
	const toLogin = inject(Router).createUrlTree(['/login']);

	if (session.isLoggedIn()) {
		const role = session.role();

		if (route.data && !route.data['role'].includes(role)) {
			return toLogin;
		} else {
			return true;
		}
	} else {
		return toLogin;
	}
};
