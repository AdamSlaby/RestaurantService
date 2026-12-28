import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { DishOrderView } from '../model/dish/dish-order-view';
import { Order } from '../model/order/order';
import { DeliveryTerms } from '../model/restaurant/delivery-terms';
import { MealService } from '../service/meal.service';
import { MenuService } from '../service/menu.service';
import { RestaurantService } from '../service/restaurant.service';
import { ErrorUtility } from '../utility/error-utility';
import { wholeGrosze } from '../utility/money';
import { VisitorStore } from './visitor.store';

interface BasketState {
	/** The ordered dishes by dish id, each at its amount and the price of that amount. */
	basket: ReadonlyMap<number, Order>;
	/** The dishes the customer can order from the current menu. */
	dishes: readonly DishOrderView[];
	/** What the visitor's restaurant delivers for; null until loaded. */
	deliveryTerms: DeliveryTerms | null;
}

/** The unit price an order was added at, kept when its amount changes. */
function unitPrice(order: Order): number {
	return wholeGrosze(order.price / order.amount);
}

/** The backend's reasons for refusing a dish, by field. */
export interface DishRefusal {
	dishId: number;
	errors: Map<string, string>;
}

/** The customer's basket on the order page; every change gives a new basket, so readers of the signal see it. */
export const BasketStore = signalStore(
	{ providedIn: 'root' },
	withState<BasketState>({ basket: new Map(), dishes: [], deliveryTerms: null }),
	withComputed(({ basket, dishes, deliveryTerms }) => {
		const fullPrice = computed(() =>
			wholeGrosze(
				[...basket().values()].reduce((sum, order) => sum + order.price, deliveryTerms()?.deliveryFee ?? 0),
			),
		);

		return {
			/** The menu's dishes by id, for showing an order's dish. */
			dishById: computed(() => new Map(dishes().map((dish) => [dish.id, dish]))),
			/** The ordered dishes' price with the delivery fee. */
			fullPrice,
			belowMinimum: computed(() => fullPrice() < (deliveryTerms()?.minimalDeliveryPrice ?? 0)),
		};
	}),
	withMethods((store, menuService = inject(MenuService)) => ({
		/** Loads the dishes of the current menu. */
		loadDishes: rxMethod<void>(
			pipe(
				switchMap(() =>
					menuService.getDisheOrderViewsFromMenu().pipe(
						tap((dishes) => patchState(store, { dishes })),
						catchError(() => EMPTY),
					),
				),
			),
		),
	})),
	withMethods((store, restaurantService = inject(RestaurantService), visitor = inject(VisitorStore)) => ({
		/** Loads the delivery fee and the minimum of the visitor's restaurant. */
		loadDeliveryTerms: rxMethod<void>(
			pipe(
				tap(() => patchState(store, { deliveryTerms: null })),
				switchMap(() =>
					restaurantService.getDeliveryTerms(visitor.restaurantId()).pipe(
						tap((deliveryTerms) => patchState(store, { deliveryTerms })),
						catchError(() => EMPTY),
					),
				),
			),
		),
	})),
	withMethods((store) => {
		const withOrder = (dishId: number, order: Order | null): void => {
			const basket = new Map(store.basket());

			if (order === null) {
				basket.delete(dishId);
			} else {
				basket.set(dishId, { ...order, price: wholeGrosze(order.price) });
			}

			patchState(store, { basket });
		};

		return {
			/** Adds the dish's amount, to its existing order at the unit price already in the basket. */
			addOrder(dish: DishOrderView): void {
				const order = store.basket().get(dish.id);

				withOrder(
					dish.id,
					order
						? {
								...order,
								amount: order.amount + dish.amount,
								price: order.price + dish.amount * unitPrice(order),
							}
						: { dishId: dish.id, name: dish.name, amount: dish.amount, price: dish.price * dish.amount },
				);
			},
			addPortion(dishId: number): void {
				const order = store.basket().get(dishId);

				if (order) {
					withOrder(dishId, { ...order, amount: order.amount + 1, price: order.price + unitPrice(order) });
				}
			},
			/** Takes one portion off the order, or the whole order when it has one portion. */
			removePortion(dishId: number): void {
				const order = store.basket().get(dishId);

				if (order) {
					withOrder(
						dishId,
						order.amount === 1
							? null
							: { ...order, amount: order.amount - 1, price: order.price - unitPrice(order) },
					);
				}
			},
			empty(): void {
				patchState(store, { basket: new Map() });
			},
		};
	}),
	withMethods((store, mealService = inject(MealService), visitor = inject(VisitorStore)) => {
		let lastCheck: Promise<unknown> = Promise.resolve();

		/** Asks the backend about the portions the order would have; null when it accepts them. */
		const refusalOf = (order: Order): Promise<DishRefusal | null> =>
			firstValueFrom(mealService.validateOrder(visitor.restaurantId(), order)).then(
				() => null,
				(error: unknown) => ({ dishId: order.dishId, errors: ErrorUtility.fieldErrors(error) }),
			);

		/** Checks run one after another, so each counts the portions the one before it added. */
		const inTurn = (check: () => Promise<DishRefusal | null>): Promise<DishRefusal | null> => {
			const result = lastCheck.then(check);

			lastCheck = result;

			return result;
		};

		return {
			/** Adds the dish's amount once the backend accepts it with the portions in the basket; else the refusal. */
			order(dish: DishOrderView): Promise<DishRefusal | null> {
				return inTurn(async () => {
					const amount = (store.basket().get(dish.id)?.amount ?? 0) + dish.amount;
					const refusal = await refusalOf({ dishId: dish.id, name: dish.name, amount, price: dish.price });

					if (refusal === null) {
						store.addOrder(dish);
					}

					return refusal;
				});
			},
			/** Adds one portion to an order in the basket once the backend accepts it; else the refusal. */
			orderPortion(dishId: number): Promise<DishRefusal | null> {
				return inTurn(async () => {
					const order = store.basket().get(dishId);

					if (!order) {
						return null;
					}

					const refusal = await refusalOf({ ...order, amount: order.amount + 1, price: unitPrice(order) });

					if (refusal === null) {
						store.addPortion(dishId);
					}

					return refusal;
				});
			},
		};
	}),
);
