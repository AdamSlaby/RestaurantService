import { Injectable, inject } from '@angular/core';
import { Router, UrlTree } from '@angular/router';

import { Observable } from 'rxjs';

@Injectable({
	providedIn: 'root',
})
export class RestaurantGuard {
	private router = inject(Router);

	canActivate(): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
		if (!sessionStorage.getItem('restaurantId')) {
			this.router.navigateByUrl('/');

			return false;
		} else {
			return true;
		}
	}
}
