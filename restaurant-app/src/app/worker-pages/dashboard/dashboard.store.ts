import { computed, inject, Signal } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { RxMethod, rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, finalize, firstValueFrom, Observable, pipe, switchMap, tap } from 'rxjs';

import { Chart } from '../../model/chart/chart';
import { OrderType } from '../../model/order-type';
import { ActiveOrder } from '../../model/order/active-order';
import { OrderService } from '../../service/order.service';
import { StatisticService } from '../../service/statistic.service';
import { ListState, loadedState } from '../../shared/list-state/list-state';
import { SessionStore, WorkerRestaurant } from '../../store/session.store';
import { ErrorUtility } from '../../utility/error-utility';

/** The day's figures, each with its own refresh button. */
type Figure = 'income' | 'ordersAmount' | 'mealsAmount' | 'activeOrdersAmount';

interface DashboardState {
	income: number | null;
	ordersAmount: number | null;
	mealsAmount: number | null;
	activeOrdersAmount: number | null;
	/** When the income was last loaded, which the page shows as the figures' time. */
	lastUpdateTime: Temporal.Instant;
	chart: Chart[];
	activeOrders: ActiveOrder[] | null;
	_activeOrdersFailed: boolean;
	completing: boolean;
	completionError: string | null;
}

/** Loads with `fetch` for the restaurant it is given, again on every change, and nothing while logged out. */
function loader<T>(
	fetch: (restaurantId: string | null) => Observable<T>,
	keep: (value: T) => void,
	fail: () => void = (): void => undefined,
): RxMethod<WorkerRestaurant | null> {
	return rxMethod<WorkerRestaurant | null>(
		pipe(
			filter((restaurant) => restaurant !== null),
			switchMap((restaurant) =>
				fetch(restaurant.id).pipe(
					tap(keep),
					catchError(() => {
						fail();

						return EMPTY;
					}),
				),
			),
		),
	);
}

/** The worker dashboard: the day's figures, the orders by hour and the active orders of the chosen restaurant. */
export const DashboardStore = signalStore(
	withState<DashboardState>(() => ({
		income: null,
		ordersAmount: null,
		mealsAmount: null,
		activeOrdersAmount: null,
		lastUpdateTime: Temporal.Now.instant(),
		chart: [],
		activeOrders: null,
		_activeOrdersFailed: false,
		completing: false,
		completionError: null,
	})),
	withComputed(({ activeOrders, _activeOrdersFailed }) => ({
		activeOrdersState: computed((): ListState => {
			const loaded = activeOrders();

			if (_activeOrdersFailed()) {
				return 'failed';
			}

			return loaded === null ? 'loading' : loadedState(loaded.length, false);
		}),
	})),
	withMethods((store, statisticService = inject(StatisticService), orderService = inject(OrderService)) => ({
		_loadIncome: loader(
			(restaurantId) => statisticService.getTodayIncome(restaurantId),
			(income) => patchState(store, { income, lastUpdateTime: Temporal.Now.instant() }),
		),
		_loadOrdersAmount: loader(
			(restaurantId) => statisticService.getTodayDeliveredOrdersAmount(restaurantId),
			(ordersAmount) => patchState(store, { ordersAmount }),
		),
		_loadMealsAmount: loader(
			(restaurantId) => statisticService.getTodayDeliveredMealsAmount(restaurantId),
			(mealsAmount) => patchState(store, { mealsAmount }),
		),
		_loadActiveOrdersAmount: loader(
			(restaurantId) => statisticService.getActiveOrdersAmount(restaurantId),
			(activeOrdersAmount) => patchState(store, { activeOrdersAmount }),
		),
		_loadChart: loader(
			(restaurantId) => statisticService.getOrderAmountFromHours(restaurantId),
			(chart) => patchState(store, { chart: [chart] }),
		),
		_loadActiveOrders: loader(
			(restaurantId) => orderService.getActiveOrders(restaurantId),
			(activeOrders) =>
				patchState(store, {
					_activeOrdersFailed: false,
					activeOrders: activeOrders.map((order) => ({
						...order,
						orderDate: Temporal.Instant.from(order.orderDate),
					})),
				}),
			() => patchState(store, { _activeOrdersFailed: true }),
		),
	})),
	withMethods((store, session = inject(SessionStore), orderService = inject(OrderService)) => {
		const figures: Record<Figure, RxMethod<WorkerRestaurant | null>> = {
			income: store._loadIncome,
			ordersAmount: store._loadOrdersAmount,
			mealsAmount: store._loadMealsAmount,
			activeOrdersAmount: store._loadActiveOrdersAmount,
		};

		return {
			/** Loads everything for the restaurant the signal holds, and again whenever it changes. */
			_follow(restaurant: Signal<WorkerRestaurant | null>): void {
				store._loadChart(restaurant);
				store._loadActiveOrders(restaurant);
				Object.values(figures).forEach((load) => load(restaurant));
			},
			/** Loads one figure again for the chosen restaurant; asked for by the worker, so sent even if the session ended elsewhere. */
			refresh(figure: Figure): void {
				figures[figure]({ id: session.chosenRestaurant() });
			},
			clearCompletionError(): void {
				patchState(store, { completionError: null });
			},
			/** Marks the order as done and takes it off the list; false, with the reason in `completionError`, when it fails. */
			complete(order: ActiveOrder): Promise<boolean> {
				patchState(store, { completing: true, completionError: null });

				return firstValueFrom(
					(order.orderType === OrderType.ONLINE
						? orderService.completeOnlineOrder(order.id)
						: orderService.completeRestaurantOrder(order.id)
					).pipe(finalize(() => patchState(store, { completing: false }))),
				).then(
					() => {
						patchState(store, {
							activeOrders: (store.activeOrders() ?? []).filter((active) => active.id !== order.id),
						});

						return true;
					},
					(error: unknown) => {
						patchState(store, {
							completionError: ErrorUtility.reason(error, 'dashboard.page.completionFailed'),
						});

						return false;
					},
				);
			},
		};
	}),
	withHooks({
		onInit(store): void {
			store._follow(inject(SessionStore).workerRestaurant);
		},
	}),
);
