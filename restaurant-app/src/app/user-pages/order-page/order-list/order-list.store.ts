import { inject } from '@angular/core';

import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { BasketStore, DishRefusal } from '../../../store/basket.store';

interface OrderListState {
	/** The last dish ordered here, when the backend refused it. */
	refusal: DishRefusal | null;
}

/** One list of dishes to order: puts a dish into the basket, or keeps the reason why it cannot be ordered. */
export const OrderListStore = signalStore(
	withState<OrderListState>({ refusal: null }),
	withMethods((store, basket = inject(BasketStore)) => ({
		/** Orders `amount` portions of the dish; the reasons are in `refusal` when the backend refuses. */
		async order(dish: DishOrderView, amount: number): Promise<void> {
			patchState(store, { refusal: await basket.order({ ...dish, amount }) });
		},
	})),
);
