import { CurrencyPipe } from '@angular/common';
import { AfterViewInit, Component, ChangeDetectionStrategy, inject, input, output } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';

import { Order } from 'src/app/model/order/order';
import { MealService } from 'src/app/service/meal.service';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { ErrorUtility } from '../../../utility/error-utility';

@Component({
	selector: 'app-order-list',
	templateUrl: './order-list.component.html',
	styleUrls: ['./order-list.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, CurrencyPipe],
})
export class OrderListComponent implements AfterViewInit {
	private mealService = inject(MealService);

	readonly dishes = input.required<DishOrderView[]>();
	readonly addOrder = output<DishOrderView>();
	errors: Map<string, string> = new Map<string, string>();
	faMinus = faMinus;
	faPlus = faPlus;

	ngAfterViewInit() {
		const element = document.getElementById('dish-' + (this.dishes().length - 1));

		if (element) {
			element.classList.remove('border-bottom');
		}
	}

	addToBasket(dish: DishOrderView, index: number) {
		const restaurantId = sessionStorage.getItem('restaurantId');

		this.mealService.validateOrder(restaurantId, this.mapDishToOrder(dish)).subscribe(
			() => {
				this.addOrder.emit(dish);
			},
			(error) => {
				this.errors = new Map(
					[...ErrorUtility.fieldErrors(error)].map(([field, message]) => [field + index, message]),
				);
				console.error(error);
			},
		);
	}

	removeDish(dish: DishOrderView) {
		dish.amount--;
	}

	addDish(dish: DishOrderView) {
		dish.amount++;
	}

	mapDishToOrder(dish: DishOrderView) {
		return {
			dishId: dish.id,
			name: dish.name,
			amount: dish.amount,
			price: dish.price,
		} as Order;
	}
}
