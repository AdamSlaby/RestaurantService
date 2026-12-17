import { Injectable, inject } from '@angular/core';
import { Router, UrlTree } from '@angular/router';

import { Observable } from 'rxjs';

@Injectable({
	providedIn: 'root',
})
export class ReservationGuard {
	private router = inject(Router);

	canActivate(): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
		if (!(sessionStorage.getItem('peopleNr') && sessionStorage.getItem('date'))) {
			this.router.navigateByUrl('/reservation');

			return false;
		} else {
			return true;
		}
	}
}
