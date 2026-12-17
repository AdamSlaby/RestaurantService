import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const reservationGuard: CanActivateFn = () => {
	if (!(sessionStorage.getItem('peopleNr') && sessionStorage.getItem('date'))) {
		inject(Router).navigateByUrl('/reservation');

		return false;
	} else {
		return true;
	}
};
