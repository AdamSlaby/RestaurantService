import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';

import { PageNavigation } from '../service/page-navigation';
import { SessionService } from '../service/session.service';

export const authenticationGuard: CanActivateFn = (route) => {
	const pageNavigation = inject(PageNavigation);
	const session = inject(SessionService);

	if (session.isLoggedIn()) {
		const role = session.role();

		if (route.data && !route.data['role'].includes(role)) {
			pageNavigation.replace('/login');

			return false;
		} else {
			return true;
		}
	} else {
		pageNavigation.replace('/login');

		return false;
	}
};
