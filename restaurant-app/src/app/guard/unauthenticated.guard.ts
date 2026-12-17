import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionService } from '../service/session.service';

export const unauthenticatedGuard: CanActivateFn = () => {
	if (inject(SessionService).isLoggedIn()) {
		return inject(Router).createUrlTree(['/admin']);
	} else {
		return true;
	}
};
