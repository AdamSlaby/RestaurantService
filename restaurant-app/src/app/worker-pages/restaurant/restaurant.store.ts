import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { Address } from '../../model/address';
import { Restaurant, RestaurantOpeningHour } from '../../model/restaurant/restaurant';
import { Table } from '../../model/table';
import { RestaurantService } from '../../service/restaurant.service';
import { SessionStore } from '../../store/session.store';
import { DateUtility } from '../../utility/date-utility';
import { ErrorUtility } from '../../utility/error-utility';

/** The id the backend takes for the tables of a restaurant not saved yet. */
const NEW_RESTAURANT_ID = '-1';

/** What the worker filled in on the restaurant form, in the shape of the restaurant the backend takes. */
export interface RestaurantDraft {
	email: string;
	phoneNr: string;
	deliveryFee: number | null;
	minimalDeliveryPrice: number | null;
	address: Address;
	openingHours: RestaurantOpeningHour[];
}

interface RestaurantState {
	/** The chosen restaurant as loaded, or as saved last. */
	restaurant: Restaurant | null;
	/** True while the form is for a new restaurant. */
	isNew: boolean;
	ownTables: Table[];
	newTables: Table[];
	loading: boolean;
	saving: boolean;
	saved: boolean;
	errors: Map<string, string>;
}

function withParsedHours(restaurant: Restaurant): Restaurant {
	return {
		...restaurant,
		openingHours: restaurant.openingHours.map((hour) => ({
			...hour,
			fromHour: hour.fromHour && DateUtility.parseAsUtc(hour.fromHour),
			toHour: hour.toHour && DateUtility.parseAsUtc(hour.toHour),
		})),
	};
}

/** The restaurant page: the chosen restaurant's data, or a new restaurant, its tables, and saving it. */
export const RestaurantStore = signalStore(
	withState<RestaurantState>(() => ({
		restaurant: null,
		isNew: false,
		ownTables: [],
		newTables: [],
		loading: false,
		saving: false,
		saved: false,
		errors: new Map(),
	})),
	withComputed(({ isNew, ownTables, newTables, loading, saving }, session = inject(SessionStore)) => ({
		/** The restaurant whose data is loaded; null while no single restaurant is chosen. */
		request: computed(() => session.workerRestaurant()?.id ?? null),
		restaurantChosen: computed(() => session.chosenRestaurant() !== null),
		tables: computed(() => (isNew() ? newTables() : ownTables())),
		/** The restaurant the table requests name: the chosen one, or the stand-in id of a new one. */
		tablesOf: computed(() => (isNew() ? NEW_RESTAURANT_ID : session.chosenRestaurant())),
		/** The save button waits for the restaurant to load and for a save. */
		busy: computed(() => loading() || saving()),
	})),
	withMethods((store, restaurantService = inject(RestaurantService)) => ({
		_load: rxMethod<string | null>(
			pipe(
				filter((restaurantId) => restaurantId !== null),
				tap(() => patchState(store, { loading: true })),
				switchMap((restaurantId) =>
					restaurantService.getRestaurant(restaurantId).pipe(
						tap((restaurant) =>
							patchState(store, {
								restaurant: withParsedHours(restaurant),
								ownTables: restaurant.tables,
								loading: false,
							}),
						),
						catchError(() => {
							patchState(store, { loading: false });

							return EMPTY;
						}),
					),
				),
			),
		),
		startNew(): void {
			patchState(store, { isNew: true, saved: false, errors: new Map<string, string>(), newTables: [] });
		},
		editOwn(): void {
			patchState(store, { isNew: false });
		},
	})),
	withMethods((store, restaurantService = inject(RestaurantService)) => ({
		/** Adds a table with these seats; the backend gives it its number. False when it fails. */
		addTable(seats: number | null): Promise<boolean> {
			const isNew = store.isNew();

			return firstValueFrom(restaurantService.getTable(seats, store.tablesOf())).then(
				(table) => {
					patchState(
						store,
						isNew
							? { newTables: [...store.newTables(), table] }
							: { ownTables: [...store.ownTables(), table] },
					);

					return true;
				},
				() => false,
			);
		},
		/** Removes a table at once through the backend. False when it fails. */
		removeTable(tableId: number): Promise<boolean> {
			const isNew = store.isNew();
			const others = (tables: Table[]): Table[] => tables.filter((table) => table.id !== tableId);

			return firstValueFrom(restaurantService.removeRestaurantTable(store.tablesOf(), tableId)).then(
				() => {
					patchState(
						store,
						isNew ? { newTables: others(store.newTables()) } : { ownTables: others(store.ownTables()) },
					);

					return true;
				},
				() => false,
			);
		},
	})),
	withMethods((store, restaurantService = inject(RestaurantService), session = inject(SessionStore)) => ({
		/** Adds the new restaurant or changes the chosen one; false, with the reasons in `errors`, when it fails. */
		save(draft: RestaurantDraft): Promise<boolean> {
			const isNew = store.isNew();
			const restaurant: Restaurant = {
				restaurantId: isNew ? null : (store.restaurant()?.restaurantId ?? null),
				...draft,
				deliveryFee: draft.deliveryFee ?? 0,
				minimalDeliveryPrice: draft.minimalDeliveryPrice ?? 0,
				tables: store.tables(),
			};
			const failed = (error: unknown): boolean => {
				patchState(store, { saving: false, saved: false, errors: ErrorUtility.fieldErrors(error) });

				return false;
			};

			patchState(store, { saving: true, errors: new Map<string, string>() });

			return isNew
				? firstValueFrom(restaurantService.addRestaurant(restaurant)).then(() => {
						patchState(store, { saving: false, saved: true, newTables: [] });
						restaurantService.restaurantsChanged.next();

						return true;
					}, failed)
				: firstValueFrom(restaurantService.updateRestaurant(restaurant, session.chosenRestaurant())).then(
						() => {
							patchState(store, { saving: false, saved: true, restaurant });

							return true;
						},
						failed,
					);
		},
	})),
	withHooks({
		onInit(store): void {
			store._load(store.request);
		},
	}),
);
