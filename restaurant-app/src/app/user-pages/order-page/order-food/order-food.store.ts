import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { BasketStore } from '../../../store/basket.store';
import { DishTypesStore } from '../../../store/dish-types.store';

const SHORTEST_PHRASE = 3;

interface OrderFoodState {
	/** The dish type of the tab chosen last; null while the first tab is shown. */
	chosenTab: number | null;
	/** The phrase to search by; null while it is too short and the tab's dishes are shown. */
	phrase: string | null;
	/** The portions chosen for each dish before it is ordered, by dish id; kept across tabs. */
	amounts: ReadonlyMap<number, number>;
}

/** The dishes to order on the order page: tabs by dish type, a search by name and the chosen portions. */
export const OrderFoodStore = signalStore(
	withState<OrderFoodState>(() => ({ chosenTab: null, phrase: null, amounts: new Map() })),
	withComputed(({ chosenTab }, dishTypes = inject(DishTypesStore)) => ({
		tabs: dishTypes.sections,
		tab: computed(() => chosenTab() ?? dishTypes.sections().at(0)?.typeId),
	})),
	withComputed(({ tab, phrase }, basket = inject(BasketStore)) => ({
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
			showTab(chosenTab: number): void {
				patchState(store, { chosenTab });
			},
			/** Searches by the phrase once it has three letters; a shorter one shows the tab's dishes. */
			search(phrase: string): void {
				patchState(store, { phrase: phrase.length >= SHORTEST_PHRASE ? phrase : null });
			},
			/** Back to the first tab's dishes. */
			clearSearch(): void {
				patchState(store, { chosenTab: null, phrase: null });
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
