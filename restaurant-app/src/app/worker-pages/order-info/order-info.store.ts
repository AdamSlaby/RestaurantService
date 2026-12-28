import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { Address } from '../../model/address';
import { DishListView } from '../../model/dish/dish-list-view';
import { OrderType } from '../../model/order-type';
import { DishCheck } from '../../model/order/dish-check';
import { OnlineOrder } from '../../model/order/online-order';
import { OnlineOrderInfo } from '../../model/order/online-order-info';
import { Order } from '../../model/order/order';
import { OrderInfo } from '../../model/order/order-info';
import { OrderShortInfo } from '../../model/order/order-short-info';
import { RestaurantOrder } from '../../model/order/restaurant-order';
import { RestaurantOrderInfo } from '../../model/order/restaurant-order-info';
import { PaymentMethod } from '../../model/payment-method';
import { MealService } from '../../service/meal.service';
import { OrderService } from '../../service/order.service';
import { RestaurantService } from '../../service/restaurant.service';
import { SessionStore, WorkerRestaurant } from '../../store/session.store';
import { ErrorUtility } from '../../utility/error-utility';
import { MapperUtility } from '../../utility/mapper-utility';
import { wholeGrosze } from '../../utility/money';
import { dishRefusals, RefusedDish } from '../../utility/refused-dishes';

/** The order the details show: one from the list, or a new order of that type. */
export type ShownOrder = OrderShortInfo | OrderType.ONLINE | OrderType.RESTAURANT;

/** What the worker filled in on a new online order, in the shape of the order the backend reserves. */
export interface OnlineOrderDraft {
	name: string;
	surname: string;
	email: string;
	phoneNr: string;
	address: Address;
	floor: number | null;
	paymentMethod: PaymentMethod;
	orders: OrderInfo[];
}

/** What the worker filled in on a restaurant order. */
export interface RestaurantOrderDraft {
	orders: OrderInfo[];
	tableId: number | null;
}

interface OrderInfoState {
	shown: ShownOrder;
	onlineOrder: OnlineOrderInfo | null;
	restaurantOrder: RestaurantOrderInfo | null;
	dishes: DishListView[];
	cities: string[];
	tables: number[];
	saving: boolean;
	/** True while a dish is checked against the stock. */
	checking: boolean;
	saved: boolean;
	/** The backend's messages by field, from the last save it refused. */
	errors: Map<string, string>;
	/** The dishes the backend refused in the last save, with the reasons. */
	refusedDishes: RefusedDish[];
	/** Why the dish typed in could not be added. */
	dishError: string | null;
}

function withMoments<T extends Pick<OnlineOrderInfo, 'orderDate' | 'deliveryDate'>>(order: T): T {
	return {
		...order,
		orderDate: Temporal.Instant.from(order.orderDate),
		deliveryDate: order.deliveryDate && Temporal.Instant.from(order.deliveryDate),
	};
}

/** The stock check's body for a dish and the amount typed. */
export function dishCheckOf(dish: DishListView, amount: number | null): DishCheck {
	return { dishId: dish.id, amount, name: dish.name, price: wholeGrosze(dish.price * (amount ?? 0)) };
}

function onlineOrderOf(draft: OnlineOrderDraft, restaurantId: string | null): OnlineOrder {
	return { ...draft, restaurantId, orders: draft.orders.map((row) => MapperUtility.mapOrderInfoToOrder(row)) };
}

/** A restaurant order's body: only the dishes added since it was loaded, and their price. */
function restaurantOrderOf(draft: RestaurantOrderDraft, restaurantId: string | null): RestaurantOrder {
	const orders = draft.orders
		.filter((row) => row.isNew === true)
		.map((row) => MapperUtility.mapOrderInfoToOrder(row));

	return {
		tableId: draft.tableId ?? 0,
		restaurantId,
		orders,
		price: wholeGrosze(orders.reduce((sum, order) => sum + order.price, 0)),
	};
}

/** The order details beside the orders list: the order shown, what its form offers, saving it. */
export const OrderInfoStore = signalStore(
	withState<OrderInfoState>(() => ({
		shown: OrderType.ONLINE,
		onlineOrder: null,
		restaurantOrder: null,
		dishes: [],
		cities: [],
		tables: [],
		saving: false,
		checking: false,
		saved: false,
		errors: new Map(),
		refusedDishes: [],
		dishError: null,
	})),
	withComputed(({ shown, onlineOrder, restaurantOrder, saving, checking }) => ({
		isNew: computed(() => typeof shown() === 'string'),
		isOnline: computed(() => {
			const order = shown();

			return typeof order === 'string' ? order === OrderType.ONLINE : order.type === OrderType.ONLINE;
		}),
		completed: computed(() => {
			const order = shown();

			return typeof order !== 'string' && order.completed;
		}),
		/** An existing online order, or a completed one, is only shown: it has no save button. */
		readOnly: computed(() => {
			const order = shown();

			return typeof order !== 'string' && (order.type === OrderType.ONLINE || order.completed);
		}),
		order: computed(() => onlineOrder() ?? restaurantOrder()),
		/** A new order, or an existing one once it is loaded. */
		ready: computed(() => typeof shown() === 'string' || onlineOrder() !== null || restaurantOrder() !== null),
		/** Whether the order shown has been paid; only online orders record it. */
		paid: computed(() => onlineOrder()?.paid ?? false),
		/** The save button waits for a save and for a dish's stock check. */
		busy: computed(() => saving() || checking()),
	})),
	withMethods((store, orderService = inject(OrderService)) => ({
		/** Shows this order, or a new one; a later order cancels an earlier answer. */
		show: rxMethod<ShownOrder>(
			pipe(
				tap((shown) => patchState(store, { shown, onlineOrder: null, restaurantOrder: null })),
				switchMap((shown) =>
					typeof shown === 'string'
						? EMPTY
						: orderService.getOrderInfo(shown.id, shown.type).pipe(
								tap((info) =>
									patchState(
										store,
										shown.type === OrderType.ONLINE
											? { onlineOrder: withMoments(info.onlineOrder) }
											: { restaurantOrder: withMoments(info.restaurantOrder) },
									),
								),
								catchError(() => EMPTY),
							),
				),
			),
		),
	})),
	withMethods((store) => {
		const mealService = inject(MealService);
		const restaurantService = inject(RestaurantService);

		return {
			_loadDishes: rxMethod<void>(
				pipe(
					switchMap(() =>
						mealService.getAllMeals().pipe(
							tap((dishes) => patchState(store, { dishes })),
							catchError(() => EMPTY),
						),
					),
				),
			),
			_loadCities: rxMethod<WorkerRestaurant | null>(
				pipe(
					filter((restaurant) => restaurant !== null),
					switchMap((restaurant) =>
						restaurantService.getRestaurantShortInfo(restaurant.id).pipe(
							tap((info) => patchState(store, { cities: [info.city] })),
							catchError(() => EMPTY),
						),
					),
				),
			),
			_loadTables: rxMethod<WorkerRestaurant | null>(
				pipe(
					filter((restaurant) => restaurant !== null),
					switchMap((restaurant) =>
						restaurantService.getAllTables(restaurant.id).pipe(
							tap((tables) => patchState(store, { tables })),
							catchError(() => EMPTY),
						),
					),
				),
			),
		};
	}),
	withMethods((store) => {
		const session = inject(SessionStore);
		const orderService = inject(OrderService);

		const saved = (): boolean => {
			patchState(store, { saving: false, saved: true });

			return true;
		};
		const failed =
			(sent: Order[]) =>
			(error: unknown): boolean => {
				patchState(store, {
					saving: false,
					saved: false,
					...dishRefusals(ErrorUtility.fieldErrors(error), sent),
				});

				return false;
			};
		const startSaving = (): void =>
			patchState(store, { saving: true, errors: new Map<string, string>(), refusedDishes: [], dishError: null });

		return {
			/** Places a new online order; false, with the reasons in `errors`, when it fails. */
			placeOnline(draft: OnlineOrderDraft): Promise<boolean> {
				if (!store.isNew()) {
					return Promise.resolve(false);
				}

				const order = onlineOrderOf(draft, session.chosenRestaurant());

				startSaving();

				return firstValueFrom(orderService.reserveOrder(order)).then(saved, failed(order.orders));
			},
			/** Adds a new restaurant order, or the dishes added to the shown one; false, with the reasons in `errors`, when it fails. */
			saveRestaurant(draft: RestaurantOrderDraft): Promise<boolean> {
				const order = restaurantOrderOf(draft, session.chosenRestaurant());
				const existing = store.restaurantOrder();

				if (store.isNew()) {
					startSaving();

					return firstValueFrom(orderService.addRestaurantOrder(order)).then(saved, failed(order.orders));
				}

				if (existing === null) {
					return Promise.resolve(false);
				}

				startSaving();

				return firstValueFrom(orderService.updateRestaurantOrder(existing.id, order)).then(
					saved,
					failed(order.orders),
				);
			},
		};
	}),
	withMethods((store, session = inject(SessionStore), mealService = inject(MealService)) => ({
		/** Forgets the refused dishes once the order's dishes change. */
		dishesChanged(): void {
			patchState(store, { refusedDishes: [] });
		},
		dishNotFound(): void {
			patchState(store, { dishError: 'orders.dishes.notFound' });
		},
		/** Checks a dish against the stock; false, with the reason under the dishes, when it cannot be added. */
		checkDish(check: DishCheck): Promise<boolean> {
			patchState(store, { checking: true, dishError: null });

			return firstValueFrom(mealService.validateOrder(session.chosenRestaurant(), check)).then(
				() => {
					patchState(store, { checking: false });

					return true;
				},
				(error: unknown) => {
					patchState(
						store,
						ErrorUtility.isRejection(error)
							? { checking: false, dishError: ErrorUtility.reason(error, 'orders.dishes.addFailed') }
							: { checking: false },
					);

					return false;
				},
			);
		},
	})),
	withHooks({
		onInit(store): void {
			const session = inject(SessionStore);

			store._loadDishes();
			store._loadCities(session.workerRestaurant);
			store._loadTables(session.workerRestaurant);
		},
	}),
);
