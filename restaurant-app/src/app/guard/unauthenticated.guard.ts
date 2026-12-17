import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';

import { PageNavigation } from '../service/page-navigation';
import { SessionService } from '../service/session.service';

export const unauthenticatedGuard: CanActivateFn = () => {
	if (inject(SessionService).isLoggedIn()) {
		inject(PageNavigation).replace('/admin');

		return false;
	} else {
		return true;
	}
};
