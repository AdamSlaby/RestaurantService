import { computed, inject } from '@angular/core';

import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { AvailableHour } from '../../../model/reservation/available-hours';
import { ReservationService } from '../../../service/reservation.service';
import { VisitorStore } from '../../../store/visitor.store';
import { ReservationDraftStore } from '../reservation-draft.store';

/** The largest party chosen with a button; larger ones are picked from the group list. */
export const LARGEST_BUTTON_PARTY = 8;

interface DateReservationState {
	/** Guests chosen with a button. */
	guests: number | null;
	/** Guests chosen from the group list. */
	groupGuests: number | null;
	/** The day picked in the calendar. */
	day: Temporal.PlainDate | null;
	/** The hours with free tables on the picked day; null until they are loaded. */
	hours: AvailableHour[] | null;
}

interface HoursRequest {
	day: Temporal.PlainDate;
	people: number;
}

/** The guests and the moment chosen earlier, when the visitor comes back from the customer step. */
function fromDraft(): DateReservationState {
	const draft = inject(ReservationDraftStore);
	const number = draft.people();

	return {
		guests: number !== null && number <= LARGEST_BUTTON_PARTY ? number : null,
		groupGuests: number !== null && number > LARGEST_BUTTON_PARTY ? number : null,
		day: draft.moment()?.toPlainDate() ?? null,
		hours: null,
	};
}

/** The reservation's first step: how many guests, which day and which of its free hours. */
export const DateReservationStore = signalStore(
	withState<DateReservationState>(fromDraft),
	withComputed(({ guests, groupGuests }) => ({
		people: computed(() => guests() ?? groupGuests()),
	})),
	withMethods((store) => {
		const reservationService = inject(ReservationService);
		const visitor = inject(VisitorStore);
		const draft = inject(ReservationDraftStore);

		const loadHours = rxMethod<HoursRequest>(
			pipe(
				switchMap(({ day, people }) =>
					reservationService.getAvailableHours(day, people, visitor.restaurantId()).pipe(
						tap((hours) =>
							patchState(store, {
								hours: hours.map((hour) => ({ ...hour, hour: Temporal.PlainDateTime.from(hour.hour) })),
							}),
						),
						catchError(() => EMPTY),
					),
				),
			),
		);

		return {
			chooseGuests(guests: number): void {
				patchState(store, { guests, groupGuests: null });
			},
			chooseGroup(groupGuests: number | null): void {
				patchState(store, { guests: null, groupGuests });
			},
			/** Asks for the free hours of the picked day, for the guests chosen. */
			pickDay(picked: NgbDateStruct): void {
				const people = store.people();

				if (people === null) {
					return;
				}

				const day = Temporal.PlainDate.from(picked);

				patchState(store, { day });
				loadHours({ day, people });
			},
			/** Keeps the guests, the chosen hour and its tables for the customer step. */
			chooseHour(hour: AvailableHour): void {
				const people = store.people();

				if (people !== null) {
					draft.keep(people, hour.hour, hour.tables);
				}
			},
		};
	}),
);
