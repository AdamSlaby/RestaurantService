import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionStore } from '../store/session.store';

export const unauthenticatedGuard: CanActivateFn = () => {
	if (inject(SessionStore).isLoggedIn()) {
		return inject(Router).createUrlTree(['/admin']);
	} else {
		return true;
	}
};
