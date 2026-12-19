import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { VisitorStore } from '../store/visitor.store';

export const restaurantGuard: CanActivateFn = () => {
	if (!inject(VisitorStore).restaurantId()) {
		inject(Router).navigateByUrl('/');

		return false;
	} else {
		return true;
	}
};
