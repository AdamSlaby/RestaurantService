import { computed, inject } from '@angular/core';

import { NgbDate, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { AvailableHour } from '../../../model/reservation/available-hours';
import { ReservationService } from '../../../service/reservation.service';
import { VisitorStore } from '../../../store/visitor.store';
import { DateUtility } from '../../../utility/date-utility';

/** The largest party chosen with a button; larger ones are picked from the group list. */
const LARGEST_BUTTON_PARTY = 10;

interface DateReservationState {
	/** Guests chosen with a button. */
	guests: number | null;
	/** Guests chosen from the group list. */
	groupGuests: number | null;
	/** The day picked in the calendar, as the calendar shows it. */
	day: NgbDate | null;
	/** The local moment the hours are asked for: 14:00 of the picked day, or the moment kept from an earlier visit. */
	moment: Date | null;
	/** The hours with free tables on the picked day; null until they are loaded. */
	hours: AvailableHour[] | null;
}

interface HoursRequest {
	moment: Date;
	people: number;
}

/** What an earlier visit to this step kept in the tab's session: the guests and the chosen moment. */
function fromSession(): DateReservationState {
	const people = sessionStorage.getItem('peopleNr');
	const date = sessionStorage.getItem('date');
	const number = people ? parseInt(people) : null;
	const moment = date ? new Date(date) : null;
	const day = moment ? DateUtility.calendarDayOf(moment) : null;

	return {
		guests: number !== null && number <= LARGEST_BUTTON_PARTY ? number : null,
		groupGuests: number !== null && number > LARGEST_BUTTON_PARTY ? number : null,
		day: day ? new NgbDate(day.year, day.month, day.day) : null,
		moment,
		hours: null,
	};
}

/** The reservation's first step: how many guests, which day and which of its free hours. */
export const DateReservationStore = signalStore(
	withState<DateReservationState>(fromSession),
	withComputed(({ guests, groupGuests }) => ({
		people: computed(() => guests() ?? groupGuests()),
	})),
	withMethods((store, reservationService = inject(ReservationService), visitor = inject(VisitorStore)) => {
		const loadHours = rxMethod<HoursRequest>(
			pipe(
				switchMap(({ moment, people }) =>
					reservationService.getAvailableHours(moment, people, visitor.restaurantId()).pipe(
						tap((hours) =>
							patchState(store, { hours: hours.map((hour) => ({ ...hour, hour: new Date(hour.hour) })) }),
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
			pickDay(day: NgbDateStruct): void {
				const people = store.people();

				if (people === null) {
					return;
				}

				const moment = new Date(day.year, day.month - 1, day.day, 14, 0);

				patchState(store, { day: new NgbDate(day.year, day.month, day.day), moment });
				loadHours({ moment, people });
			},
			/** Keeps the guests, the chosen hour of the picked day and its tables for the customer step. */
			chooseHour(hour: AvailableHour): void {
				const moment = store.moment();

				if (moment === null) {
					return;
				}

				const chosen = new Date(moment);

				chosen.setHours(hour.hour.getHours(), hour.hour.getMinutes());
				sessionStorage.setItem('peopleNr', String(store.people()));
				sessionStorage.setItem('date', new Date(DateUtility.getUtcDAte(chosen)).toISOString());
				sessionStorage.setItem('tables', JSON.stringify(hour.tables));
			},
		};
	}),
);
