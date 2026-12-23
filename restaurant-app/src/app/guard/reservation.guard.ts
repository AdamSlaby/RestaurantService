import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { ReservationDraftStore } from '../user-pages/reservation-page/reservation-draft.store';

export const reservationGuard: CanActivateFn = () =>
	inject(ReservationDraftStore).chosen() || inject(Router).parseUrl('/reservation');
