import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, finalize, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { ReservationInfo } from '../../model/reservation/reservation-info';
import { ReservationShortInfo } from '../../model/reservation/reservation-short-info';
import { ReservationService } from '../../service/reservation.service';
import { ListState, loadedState } from '../../shared/list-state/list-state';
import { SessionStore } from '../../store/session.store';
import { ErrorUtility } from '../../utility/error-utility';
import { RESTAURANT_ZONE } from '../../utility/restaurant-zone';

/** What the list request asks for: the reservations of one calendar day, of one restaurant or of all with null. */
interface ReservationsRequest {
	day: Temporal.PlainDate;
	restaurantId: string | null;
}

/** A row of the list: a reservation with its tables written out. */
export interface ReservationRow extends ReservationShortInfo {
	tables: string;
	/** It has not started yet, so it can still be removed. */
	upcoming: boolean;
}

interface ReservationsState {
	/** The day shown; the restaurant's today when the page opens. */
	day: Temporal.PlainDate;
	/** The day's reservations; null until they are loaded. */
	reservations: ReservationShortInfo[] | null;
	_loadFailed: boolean;
	tableId: number | null;
	reservationId: number | null;
	/** The reservation the details dialog shows, loaded before it opens. */
	details: ReservationInfo | null;
	detailsError: string | null;
	removing: boolean;
	removalError: string | null;
}

/** The worker reservations page: one day's reservations of the chosen restaurant or of all, their filters, details and removal. */
export const ReservationsStore = signalStore(
	withState<ReservationsState>(() => ({
		day: Temporal.Now.plainDateISO(RESTAURANT_ZONE),
		reservations: null,
		_loadFailed: false,
		tableId: null,
		reservationId: null,
		details: null,
		detailsError: null,
		removing: false,
		removalError: null,
	})),
	withComputed(({ day, reservations, tableId, reservationId, details }, session = inject(SessionStore)) => ({
		/** What the list request sends; null once the session ends. */
		request: computed((): ReservationsRequest | null => {
			const restaurant = session.workerRestaurant();

			return restaurant ? { day: day(), restaurantId: restaurant.id } : null;
		}),
		/** The rows are of several restaurants, so each says which. */
		allRestaurants: computed(() => session.chosenRestaurant() === null),
		/** The reservations of the typed table, or the one with the typed id; all of them when neither is typed. */
		shown: computed((): ReservationRow[] => {
			const table = tableId();
			const wanted = reservationId();
			const now = Temporal.Now.plainDateTimeISO(RESTAURANT_ZONE);

			return (reservations() ?? [])
				.filter(
					(reservation) =>
						(!table || reservation.tableIds.includes(table)) && (!wanted || reservation.id === wanted),
				)
				.map((reservation) => ({
					...reservation,
					tables: reservation.tableIds.join(', '),
					upcoming: Temporal.PlainDateTime.compare(reservation.fromHour, now) > 0,
				}));
		}),
		detailsTables: computed(() => details()?.tableIds.join(', ') ?? ''),
	})),
	withComputed(({ reservations, shown, _loadFailed }) => ({
		listState: computed((): ListState => {
			const loaded = reservations();

			if (_loadFailed()) {
				return 'failed';
			}

			return loaded === null ? 'loading' : loadedState(shown().length, loaded.length > 0);
		}),
	})),
	withMethods((store, reservationService = inject(ReservationService)) => ({
		_load: rxMethod<ReservationsRequest | null>(
			pipe(
				filter((request) => request !== null),
				switchMap((request) =>
					reservationService.getReservations(request.day, request.restaurantId).pipe(
						tap((reservations) =>
							patchState(store, {
								_loadFailed: false,
								reservations: reservations.map((reservation) => ({
									...reservation,
									fromHour: Temporal.PlainDateTime.from(reservation.fromHour),
									toHour: Temporal.PlainDateTime.from(reservation.toHour),
								})),
							}),
						),
						catchError(() => {
							patchState(store, { _loadFailed: true });

							return EMPTY;
						}),
					),
				),
			),
		),
		chooseDay(day: Temporal.PlainDate): void {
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
						details: {
							...details,
							fromHour: Temporal.PlainDateTime.from(details.fromHour),
							toHour: Temporal.PlainDateTime.from(details.toHour),
						},
					});

					return true;
				},
				(error: unknown) => {
					patchState(store, {
						detailsError: ErrorUtility.reason(error, 'reservations.page.detailsFailed'),
					});

					return false;
				},
			);
		},
		/** Removes a reservation from the day's list; false, with the reason in `removalError`, when it fails. */
		remove(reservationId: number): Promise<boolean> {
			patchState(store, { removing: true });

			return firstValueFrom(
				reservationService
					.deleteReservation(reservationId)
					.pipe(finalize(() => patchState(store, { removing: false }))),
			).then(
				() => {
					patchState(store, {
						reservations: (store.reservations() ?? []).filter(
							(reservation) => reservation.id !== reservationId,
						),
					});

					return true;
				},
				(error: unknown) => {
					patchState(store, { removalError: ErrorUtility.reason(error, 'reservations.page.removeFailed') });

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
