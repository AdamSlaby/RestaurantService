import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, pipe, startWith, switchMap, tap } from 'rxjs';

import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { LoginService } from '../../service/login.service';
import { PageNavigation } from '../../service/page-navigation';
import { RestaurantService } from '../../service/restaurant.service';
import { NotificationStore } from '../../store/notification.store';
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
		const loginService = inject(LoginService);
		const navigation = inject(PageNavigation);
		const notifications = inject(NotificationStore);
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
			/** Ends the session and leaves through Keycloak's logout; when that fails the employee is still signed in, and is told so. */
			async logOut(): Promise<void> {
				try {
					const next = await firstValueFrom(loginService.logOut());

					session.end();
					navigation.assign(next);
				} catch {
					if (session.isLoggedIn()) {
						notifications.show('workerNav.page.logoutFailed');
					}
				}
			},
		};
	}),
	withHooks({
		onInit(store): void {
			store._loadRestaurants();
		},
	}),
);
