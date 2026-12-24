import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { DISH_TYPES } from '../../../model/dish/dish-types';
import { BasketStore } from '../../../store/basket.store';

/** The dish type of each tab, in tab order. */
const TAB_TYPES: number[] = [
	DISH_TYPES.soups,
	DISH_TYPES.mainDishes,
	DISH_TYPES.fish,
	DISH_TYPES.salads,
	DISH_TYPES.desserts,
	DISH_TYPES.beverages,
];
const SHORTEST_PHRASE = 3;

interface OrderFoodState {
	tab: number;
	/** The last phrase long enough to search by; null while the tabs show their dishes. */
	phrase: string | null;
	/** The portions chosen for each dish before it is ordered, by dish id; kept across tabs. */
	amounts: ReadonlyMap<number, number>;
}

/** The dishes to order on the order page: tabs by dish type, a search by name and the chosen portions. */
export const OrderFoodStore = signalStore(
	withState<OrderFoodState>(() => ({ tab: 0, phrase: null, amounts: new Map() })),
	withComputed(({ tab, phrase }, basket = inject(BasketStore)) => ({
		shown: computed(() => {
			const searched = phrase();

			return searched === null
				? basket.dishes().filter((dish) => dish.typeId === TAB_TYPES[tab()])
				: basket.dishes().filter((dish) => dish.name.toLowerCase().includes(searched.toLowerCase()));
		}),
	})),
	withMethods((store) => {
		const withAmount = (dish: DishOrderView, change: number): void => {
			const amounts = new Map(store.amounts());

			amounts.set(dish.id, (amounts.get(dish.id) ?? dish.amount) + change);
			patchState(store, { amounts });
		};

		return {
			showTab(tab: number): void {
				patchState(store, { tab });
			},
			/** Searches by the phrase once it has three letters; a shorter one keeps the dishes shown. */
			search(phrase: string): void {
				if (phrase.length >= SHORTEST_PHRASE) {
					patchState(store, { phrase });
				}
			},
			/** Back to the first tab's dishes. */
			clearSearch(): void {
				patchState(store, { tab: 0, phrase: null });
			},
			addPortion(dish: DishOrderView): void {
				withAmount(dish, 1);
			},
			removePortion(dish: DishOrderView): void {
				withAmount(dish, -1);
			},
		};
	}),
);
