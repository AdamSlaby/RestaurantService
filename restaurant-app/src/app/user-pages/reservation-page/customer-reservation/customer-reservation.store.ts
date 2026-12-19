import { inject } from '@angular/core';

import { patchState, signalStore, withMethods, withProps, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

import { Reservation } from '../../../model/reservation/reservation';
import { ReservationService } from '../../../service/reservation.service';
import { VisitorStore } from '../../../store/visitor.store';
import { ErrorUtility } from '../../../utility/error-utility';

/** What the customer filled in on the reservation form. */
export interface CustomerDraft {
	firstName: string;
	surname: string;
	email: string;
	phoneNumber: string;
}

interface CustomerReservationState {
	sent: boolean;
	/** The backend's messages by form field, from the last reservation it refused. */
	errors: Map<string, string>;
}

function tablesFromSession(): number[] {
	const tables = sessionStorage.getItem('tables');
	const parsed: unknown = tables ? JSON.parse(tables) : [];

	return Array.isArray(parsed) ? parsed.filter((table): table is number => typeof table === 'number') : [];
}

/** The reservation's second step: the guests, moment and tables chosen before, and sending the reservation. */
export const CustomerReservationStore = signalStore(
	withState<CustomerReservationState>(() => ({ sent: false, errors: new Map() })),
	withProps(() => ({
		/** The number of guests chosen on the first step, as kept in the session. */
		peopleNr: sessionStorage.getItem('peopleNr') ?? '0',
		/** The chosen moment as kept in the session: a UTC time that carries the restaurant's wall-clock time. */
		date: sessionStorage.getItem('date') ?? new Date().toUTCString(),
		tables: tablesFromSession(),
	})),
	withMethods((store, reservationService = inject(ReservationService), visitor = inject(VisitorStore)) => ({
		/** Sends the reservation; false, with the backend's reasons in `errors`, when it fails. */
		send(draft: CustomerDraft): Promise<boolean> {
			const reservation: Reservation = {
				restaurantId: visitor.restaurantId(),
				name: draft.firstName,
				surname: draft.surname,
				email: draft.email,
				phoneNr: draft.phoneNumber.replaceAll(' ', ''),
				fromHour: new Date(store.date),
				peopleNr: Number.parseInt(store.peopleNr),
				tableIds: store.tables,
			};

			patchState(store, { errors: new Map<string, string>() });

			return firstValueFrom(reservationService.addReservation(reservation)).then(
				() => {
					patchState(store, { sent: true });

					return true;
				},
				(error: unknown) => {
					patchState(store, {
						errors: ErrorUtility.fieldErrors(error, { phoneNr: 'phoneNumber' }),
						sent: false,
					});

					return false;
				},
			);
		},
	})),
);
