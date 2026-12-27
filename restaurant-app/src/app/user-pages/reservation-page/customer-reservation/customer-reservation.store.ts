import { inject } from '@angular/core';

import { patchState, signalStore, withMethods, withProps, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

import { Reservation } from '../../../model/reservation/reservation';
import { ReservationService } from '../../../service/reservation.service';
import { VisitorStore } from '../../../store/visitor.store';
import { ErrorUtility } from '../../../utility/error-utility';
import { RESTAURANT_ZONE } from '../../../utility/restaurant-zone';
import { ReservationDraftStore } from '../reservation-draft.store';

/** What the customer filled in on the reservation form. */
export interface CustomerDraft {
	name: string;
	surname: string;
	email: string;
	phoneNr: string;
}

interface CustomerReservationState {
	sent: boolean;
	/** The backend's messages by form field, from the last reservation it refused. */
	errors: Map<string, string>;
}

/** The reservation's second step: the guests, moment and tables chosen before, and sending the reservation. */
export const CustomerReservationStore = signalStore(
	withState<CustomerReservationState>(() => ({ sent: false, errors: new Map() })),
	withProps(() => {
		const reservationDraft = inject(ReservationDraftStore);

		return {
			_reservationDraft: reservationDraft,
			/** The number of guests chosen on the first step. */
			peopleNr: reservationDraft.people() ?? 0,
			/** The chosen day and hour, on the restaurant's clock. */
			date: reservationDraft.moment() ?? Temporal.Now.plainDateTimeISO(RESTAURANT_ZONE),
			tables: reservationDraft.tables(),
		};
	}),
	withMethods((store, reservationService = inject(ReservationService), visitor = inject(VisitorStore)) => ({
		/** Sends the reservation; false, with the backend's reasons in `errors`, when it fails. */
		send(draft: CustomerDraft): Promise<boolean> {
			const reservation: Reservation = {
				restaurantId: visitor.restaurantId(),
				name: draft.name,
				surname: draft.surname,
				email: draft.email,
				phoneNr: draft.phoneNr.replaceAll(' ', ''),
				fromHour: store.date,
				peopleNr: store.peopleNr,
				tableIds: store.tables,
			};

			patchState(store, { errors: new Map<string, string>() });

			return firstValueFrom(reservationService.addReservation(reservation)).then(
				() => {
					patchState(store, { sent: true });
					store._reservationDraft.clear();

					return true;
				},
				(error: unknown) => {
					patchState(store, {
						errors: ErrorUtility.fieldErrors(error),
						sent: false,
					});

					return false;
				},
			);
		},
	})),
);
