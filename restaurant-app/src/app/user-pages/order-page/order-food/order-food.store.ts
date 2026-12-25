import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { dishSections } from '../../../model/dish/dish-section';
import { BasketStore } from '../../../store/basket.store';
import { withDishTypes } from '../../../store/dish-types.feature';

/** The type whose tab is shown first: the soups. */
const FIRST_TAB = 1;
const SHORTEST_PHRASE = 3;

interface OrderFoodState {
	/** The dish type of the shown tab. */
	tab: number;
	/** The last phrase long enough to search by; null while the tabs show their dishes. */
	phrase: string | null;
	/** The portions chosen for each dish before it is ordered, by dish id; kept across tabs. */
	amounts: ReadonlyMap<number, number>;
}

/** The dishes to order on the order page: tabs by dish type, a search by name and the chosen portions. */
export const OrderFoodStore = signalStore(
	withState<OrderFoodState>(() => ({ tab: FIRST_TAB, phrase: null, amounts: new Map() })),
	withDishTypes,
	withComputed(({ tab, phrase, types }, basket = inject(BasketStore)) => ({
		tabs: computed(() => dishSections(types(), basket.dishes())),
		shown: computed(() => {
			const searched = phrase();

			return searched === null
				? basket.dishes().filter((dish) => dish.typeId === tab())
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
				patchState(store, { tab: FIRST_TAB, phrase: null });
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
