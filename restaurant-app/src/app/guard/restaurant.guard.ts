import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const restaurantGuard: CanActivateFn = () => {
	if (!sessionStorage.getItem('restaurantId')) {
		inject(Router).navigateByUrl('/');

		return false;
	} else {
		return true;
	}
};
