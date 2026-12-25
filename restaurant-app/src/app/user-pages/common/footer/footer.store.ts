import { inject } from '@angular/core';

import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, map, pipe, switchMap, tap } from 'rxjs';

import { RestaurantInfo } from '../../../model/restaurant/restaurant-info';
import { RestaurantService } from '../../../service/restaurant.service';
import { VisitorStore } from '../../../store/visitor.store';

interface FooterState {
	info: RestaurantInfo | null;
}

function withTimes(info: RestaurantInfo): RestaurantInfo {
	return {
		...info,
		openingHours: info.openingHours.map((hour) => ({
			...hour,
			fromHour: Temporal.PlainTime.from(hour.fromHour),
			toHour: Temporal.PlainTime.from(hour.toHour),
		})),
	};
}

/** The public pages' footer: the chosen restaurant's address, contact and opening hours. */
export const FooterStore = signalStore(
	withState<FooterState>({ info: null }),
	withMethods((store, restaurantService = inject(RestaurantService), visitor = inject(VisitorStore)) => ({
		/** Loads nothing while no restaurant is chosen, as on the employees' login page. */
		load: rxMethod<void>(
			pipe(
				map(() => visitor.restaurantId()),
				filter((restaurantId) => restaurantId !== null),
				switchMap((restaurantId) =>
					restaurantService.getRestaurantInfo(restaurantId).pipe(
						tap((info) => patchState(store, { info: withTimes(info) })),
						catchError(() => EMPTY),
					),
				),
			),
		),
	})),
	withHooks({
		onInit(store): void {
			store.load();
		},
	}),
);
