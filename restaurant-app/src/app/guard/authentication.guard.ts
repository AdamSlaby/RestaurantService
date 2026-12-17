import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';

import { EmployeeService } from '../service/employee.service';
import { PageNavigation } from '../service/page-navigation';

export const authenticationGuard: CanActivateFn = (route) => {
	const pageNavigation = inject(PageNavigation);

	if (inject(EmployeeService).isLoggedIn()) {
		const role = localStorage.getItem('role');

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
