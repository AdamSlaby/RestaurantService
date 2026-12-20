import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { DishListView } from '../../model/dish/dish-list-view';
import { DishCheck } from '../../model/order/dish-check';
import { OnlineOrder } from '../../model/order/online-order';
import { OnlineOrderInfo } from '../../model/order/online-order-info';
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

/** The order the details show: one from the list, or a new order of that type. */
export type ShownOrder = OrderShortInfo | 'Online' | 'Restaurant';

/** What the worker filled in on a new online order. */
export interface OnlineOrderDraft {
	firstName: string;
	surname: string;
	email: string;
	phoneNumber: string;
	city: string;
	street: string;
	houseNr: string;
	flatNr: string;
	postcode: string;
	floor: number | '' | null;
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
	/** The backend's messages by field, and `order` for a dish that cannot be added. */
	errors: Map<string, string>;
}

/** The stock check's body for a dish and the amount typed. */
export function dishCheckOf(dish: DishListView, amount: number | null): DishCheck {
	return { dishId: dish.id, amount, name: dish.name, price: dish.price * (amount ?? 0) };
}

function onlineOrderOf(draft: OnlineOrderDraft, restaurantId: string | null): OnlineOrder {
	return {
		name: draft.firstName,
		surname: draft.surname,
		phoneNr: draft.phoneNumber,
		email: draft.email,
		floor: draft.floor,
		restaurantId,
		orders: draft.orders.map((row) => MapperUtility.mapOrderInfoToOrder(row)),
		address: {
			city: draft.city,
			street: draft.street,
			houseNr: draft.houseNr,
			flatNr: draft.flatNr,
			postcode: draft.postcode,
		},
		paymentMethod: draft.paymentMethod,
	};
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
		price: orders.reduce((sum, order) => sum + order.price, 0),
	};
}

/** The order details beside the orders list: the order shown, what its form offers, saving it. */
export const OrderInfoStore = signalStore(
	withState<OrderInfoState>(() => ({
		shown: 'Online',
		onlineOrder: null,
		restaurantOrder: null,
		dishes: [],
		cities: [],
		tables: [],
		saving: false,
		checking: false,
		saved: false,
		errors: new Map(),
	})),
	withComputed(({ shown, onlineOrder, restaurantOrder, saving, checking }) => ({
		isNew: computed(() => typeof shown() === 'string'),
		isOnline: computed(() => {
			const order = shown();

			return typeof order === 'string' ? order === 'Online' : order.type === 'Online';
		}),
		completed: computed(() => {
			const order = shown();

			return typeof order !== 'string' && order.completed;
		}),
		/** An existing online order, or a completed one, is only shown: it has no save button. */
		readOnly: computed(() => {
			const order = shown();

			return typeof order !== 'string' && (order.type === 'Online' || order.completed);
		}),
		order: computed(() => onlineOrder() ?? restaurantOrder()),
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
										shown.type === 'Online'
											? { onlineOrder: info.onlineOrder }
											: { restaurantOrder: info.restaurantOrder },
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
		const failed = (error: unknown): boolean => {
			patchState(store, { saving: false, saved: false, errors: ErrorUtility.fieldErrors(error) });

			return false;
		};
		const startSaving = (): void => patchState(store, { saving: true, errors: new Map<string, string>() });

		return {
			/** Places a new online order; false, with the reasons in `errors`, when it fails. */
			placeOnline(draft: OnlineOrderDraft): Promise<boolean> {
				if (!store.isNew()) {
					return Promise.resolve(false);
				}

				startSaving();

				return firstValueFrom(orderService.reserveOrder(onlineOrderOf(draft, session.chosenRestaurant()))).then(
					saved,
					failed,
				);
			},
			/** Adds a new restaurant order, or the dishes added to the shown one; false, with the reasons in `errors`, when it fails. */
			saveRestaurant(draft: RestaurantOrderDraft): Promise<boolean> {
				const order = restaurantOrderOf(draft, session.chosenRestaurant());
				const existing = store.restaurantOrder();

				if (store.isNew()) {
					startSaving();

					return firstValueFrom(orderService.addRestaurantOrder(order)).then(saved, failed);
				}

				if (existing === null) {
					return Promise.resolve(false);
				}

				startSaving();

				return firstValueFrom(orderService.updateRestaurantOrder(existing.id, order)).then(saved, failed);
			},
		};
	}),
	withMethods((store, session = inject(SessionStore), mealService = inject(MealService)) => ({
		dishNotFound(): void {
			patchState(store, {
				errors: new Map([['order', 'Nie znaleziono dania o podanej nazwie lub identyfikatorze.']]),
			});
		},
		/** Checks a dish against the stock; false, with the reason under the dishes, when it cannot be added. */
		checkDish(check: DishCheck): Promise<boolean> {
			patchState(store, { checking: true, errors: new Map<string, string>() });

			return firstValueFrom(mealService.validateOrder(session.chosenRestaurant(), check)).then(
				() => {
					patchState(store, { checking: false });

					return true;
				},
				(error: unknown) => {
					patchState(
						store,
						ErrorUtility.isRejection(error)
							? {
									checking: false,
									errors: new Map([
										['order', ErrorUtility.reason(error, 'Nie udało się dodać dania.')],
									]),
								}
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
