import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { VisitorStore } from '../store/visitor.store';

export const restaurantGuard: CanActivateFn = () =>
	Boolean(inject(VisitorStore).restaurantId()) || inject(Router).parseUrl('/');
