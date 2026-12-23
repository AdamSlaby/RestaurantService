import { inject } from '@angular/core';

import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { MealService } from '../../../service/meal.service';
import { BasketStore } from '../../../store/basket.store';
import { VisitorStore } from '../../../store/visitor.store';
import { ErrorUtility } from '../../../utility/error-utility';

interface OrderListState {
	/** The backend's reasons for refusing the last dish it refused, by field. */
	refusal: { dishId: number; errors: Map<string, string> } | null;
}

/** One list of dishes to order: asks the backend whether a dish can be ordered, then puts it into the basket. */
export const OrderListStore = signalStore(
	withState<OrderListState>({ refusal: null }),
	withMethods((store) => {
		const mealService = inject(MealService);
		const basket = inject(BasketStore);
		const visitor = inject(VisitorStore);

		return {
			/** Orders `amount` portions of the dish; false, with the reasons in `refusal`, when the backend refuses. */
			order(dish: DishOrderView, amount: number): Promise<boolean> {
				const order = { dishId: dish.id, name: dish.name, amount, price: dish.price };

				return firstValueFrom(mealService.validateOrder(visitor.restaurantId(), order)).then(
					() => {
						basket.addOrder({ ...dish, amount });

						return true;
					},
					(error: unknown) => {
						patchState(store, { refusal: { dishId: dish.id, errors: ErrorUtility.fieldErrors(error) } });

						return false;
					},
				);
			},
		};
	}),
);
