import { Injectable, inject } from '@angular/core';
import { UrlTree } from '@angular/router';

import { Observable } from 'rxjs';

import { EmployeeService } from '../service/employee.service';
import { PageNavigation } from '../service/page-navigation';

@Injectable({
	providedIn: 'root',
})
export class UnauthenticatedGuard {
	private employeeService = inject(EmployeeService);
	private pageNavigation = inject(PageNavigation);

	canActivate(): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
		if (this.employeeService.isLoggedIn()) {
			this.pageNavigation.replace('/admin');

			return false;
		} else {
			return true;
		}
	}
}
