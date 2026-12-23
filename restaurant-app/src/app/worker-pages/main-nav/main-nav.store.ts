import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, pipe, startWith, switchMap, tap } from 'rxjs';

import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { EmployeeService } from '../../service/employee.service';
import { RestaurantService } from '../../service/restaurant.service';
import { SessionStore } from '../../store/session.store';

interface MainNavState {
	/** The restaurants an admin can switch between; the last list stays when loading it again fails. */
	restaurants: RestaurantShortInfo[];
}

/** The worker shell: who is logged in, the restaurants to switch between, and logging out. */
export const MainNavStore = signalStore(
	withState<MainNavState>({ restaurants: [] }),
	withComputed((_, session = inject(SessionStore)) => ({
		isAdmin: computed(() => session.role() === 'admin'),
		isNotWaiter: computed(() => session.role() !== 'waiter'),
		fullName: computed(() => session.fullName()),
	})),
	withMethods((store) => {
		const restaurantService = inject(RestaurantService);
		const employeeService = inject(EmployeeService);
		const session = inject(SessionStore);

		return {
			/** Loads the restaurants now and again whenever a restaurant is added, changed or removed. */
			_loadRestaurants: rxMethod<void>(
				pipe(
					switchMap(() =>
						restaurantService.restaurantsChanged.pipe(
							startWith(undefined),
							switchMap(() =>
								restaurantService.getAllRestaurants().pipe(
									tap((restaurants) => patchState(store, { restaurants })),
									catchError(() => EMPTY),
								),
							),
						),
					),
				),
			),
			/** Tells the backend and ends the session, also when the backend fails; false when nobody was logged in any more. */
			logOut(): Promise<boolean> {
				const end = (): boolean => {
					if (!session.isLoggedIn()) {
						return false;
					}

					session.end();

					return true;
				};

				return firstValueFrom(employeeService.logout()).then(end, end);
			},
		};
	}),
	withHooks({
		onInit(store): void {
			store._loadRestaurants();
		},
	}),
);
