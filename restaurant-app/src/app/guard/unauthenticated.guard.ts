import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';

import { EmployeeService } from '../service/employee.service';
import { PageNavigation } from '../service/page-navigation';

export const unauthenticatedGuard: CanActivateFn = () => {
	if (inject(EmployeeService).isLoggedIn()) {
		inject(PageNavigation).replace('/admin');

		return false;
	} else {
		return true;
	}
};
