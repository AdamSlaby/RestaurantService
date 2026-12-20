import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { ReservationInfo } from '../../model/reservation/reservation-info';
import { ReservationShortInfo } from '../../model/reservation/reservation-short-info';
import { ReservationService } from '../../service/reservation.service';
import { SessionStore } from '../../store/session.store';
import { DateUtility } from '../../utility/date-utility';
import { ErrorUtility } from '../../utility/error-utility';

/** What the list request asks for: one restaurant's reservations of one calendar day. */
interface ReservationsRequest {
	day: Date;
	restaurantId: string;
}

/** A row of the list: a reservation with its tables written out. */
export interface ReservationRow extends ReservationShortInfo {
	tables: string;
}

interface ReservationsState {
	/** The day shown, as the UTC midnight of its calendar day. */
	day: Date;
	reservations: ReservationShortInfo[];
	tableId: number | null;
	reservationId: number | null;
	/** The reservation the details dialog shows, loaded before it opens. */
	details: ReservationInfo | null;
	detailsError: string | null;
	removalError: string | null;
}

/** The worker reservations page: one day's reservations of the chosen restaurant, their filters, details and removal. */
export const ReservationsStore = signalStore(
	withState<ReservationsState>(() => ({
		day: DateUtility.utcMidnightOf(DateUtility.localDayOf(new Date())),
		reservations: [],
		tableId: null,
		reservationId: null,
		details: null,
		detailsError: null,
		removalError: null,
	})),
	withComputed(({ day, reservations, tableId, reservationId, details }, session = inject(SessionStore)) => ({
		/** What the list request sends; null while no single restaurant is chosen. */
		request: computed((): ReservationsRequest | null => {
			const restaurant = session.workerRestaurant();

			return restaurant?.id ? { day: day(), restaurantId: restaurant.id } : null;
		}),
		restaurantChosen: computed(() => session.chosenRestaurant() !== null),
		/** The reservations of the typed table, or the one with the typed id; all of them when neither is typed. */
		shown: computed((): ReservationRow[] => {
			const table = tableId();
			const wanted = reservationId();

			return reservations()
				.filter(
					(reservation) =>
						(!table || reservation.tableIds.includes(table)) && (!wanted || reservation.id === wanted),
				)
				.map((reservation) => ({ ...reservation, tables: reservation.tableIds.join(', ') }));
		}),
		detailsTables: computed(() => details()?.tableIds.join(', ') ?? ''),
	})),
	withMethods((store, reservationService = inject(ReservationService)) => ({
		_load: rxMethod<ReservationsRequest | null>(
			pipe(
				filter((request) => request !== null),
				switchMap((request) =>
					reservationService.getReservations(request.day, request.restaurantId).pipe(
						tap((reservations) =>
							patchState(store, {
								reservations: reservations.map((reservation) => ({
									...reservation,
									fromHour: new Date(reservation.fromHour),
									toHour: new Date(reservation.toHour),
								})),
							}),
						),
						catchError(() => EMPTY),
					),
				),
			),
		),
		chooseDay(day: Date): void {
			patchState(store, { day });
		},
		/** Shows the reservations of this table; the id filter is emptied. */
		filterByTable(tableId: number | null): void {
			patchState(store, { tableId, reservationId: null });
		},
		/** Shows the reservation with this id; the table filter is emptied. */
		filterById(reservationId: number | null): void {
			patchState(store, { reservationId, tableId: null });
		},
		clearRemovalError(): void {
			patchState(store, { removalError: null });
		},
	})),
	withMethods((store, reservationService = inject(ReservationService)) => ({
		/** Loads a reservation's details; false, with the reason in `detailsError`, when they cannot be loaded. */
		openDetails(reservationId: number): Promise<boolean> {
			patchState(store, { detailsError: null });

			return firstValueFrom(reservationService.getReservationInfo(reservationId)).then(
				(details) => {
					patchState(store, {
						details: { ...details, fromHour: new Date(details.fromHour), toHour: new Date(details.toHour) },
					});

					return true;
				},
				(error: unknown) => {
					patchState(store, {
						detailsError: ErrorUtility.reason(error, 'Nie udało się wczytać detali rezerwacji.'),
					});

					return false;
				},
			);
		},
		/** Removes a reservation from the day's list; false, with the reason in `removalError`, when it fails. */
		remove(reservationId: number): Promise<boolean> {
			return firstValueFrom(reservationService.deleteReservation(reservationId)).then(
				() => {
					patchState(store, {
						reservations: store.reservations().filter((reservation) => reservation.id !== reservationId),
					});

					return true;
				},
				(error: unknown) => {
					patchState(store, { removalError: ErrorUtility.reason(error, 'Nie udało się usunąć rezerwacji.') });

					return false;
				},
			);
		},
	})),
	withHooks({
		onInit(store): void {
			store._load(store.request);
		},
	}),
);
