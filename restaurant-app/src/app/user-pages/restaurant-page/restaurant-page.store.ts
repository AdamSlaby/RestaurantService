import { inject } from '@angular/core';

import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { RestaurantService } from '../../service/restaurant.service';

interface RestaurantPageState {
	restaurants: RestaurantShortInfo[];
}

/** The start page: the restaurants a visitor can choose from. */
export const RestaurantPageStore = signalStore(
	withState<RestaurantPageState>({ restaurants: [] }),
	withMethods((store, restaurantService = inject(RestaurantService)) => ({
		load: rxMethod<void>(
			pipe(
				switchMap(() =>
					restaurantService.getAllRestaurants().pipe(
						tap((restaurants) => patchState(store, { restaurants })),
						catchError(() => EMPTY),
					),
				),
			),
		),
		/** Keeps the visitor's restaurant for the public pages, for this browser tab. */
		choose(restaurant: RestaurantShortInfo): void {
			sessionStorage.setItem('restaurantId', String(restaurant.restaurantId));
		},
	})),
	withHooks({
		onInit(store): void {
			store.load();
		},
	}),
);
