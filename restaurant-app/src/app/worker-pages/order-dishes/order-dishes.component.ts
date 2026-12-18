import { CurrencyPipe } from '@angular/common';
import { Component, ChangeDetectionStrategy, inject, input, output } from '@angular/core';
import { FormGroupDirective, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { DishListView } from '../../model/dish/dish-list-view';
import { Order } from '../../model/order/order';
import { OrderInfo } from '../../model/order/order-info';
import { MealService } from '../../service/meal.service';
import { SessionService } from '../../service/session.service';
import { ErrorUtility } from '../../utility/error-utility';

/** An order's dishes, kept in the parent form's `orders` control, with the row that adds a dish after a stock check. */
@Component({
	selector: 'app-order-dishes',
	templateUrl: './order-dishes.component.html',
	styleUrls: ['./order-dishes.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, FormsModule, NgbTooltip, CurrencyPipe],
})
export class OrderDishesComponent {
	protected readonly form = inject(FormGroupDirective);
	private session = inject(SessionService);
	private mealService = inject(MealService);

	readonly dishes = input.required<DishListView[]>();
	readonly removable = input.required<boolean>();
	readonly addable = input.required<boolean>();
	readonly listId = input.required<string>();
	readonly errors = input.required<Map<string, string>>();
	/** True while the stock check for a dish runs (the form's save button waits for it). */
	readonly checking = output<boolean>();

	faXmark = faXmark;
	selectedDishId!: string;
	selectedDishAmount: number | null = null;

	protected get f() {
		return this.form.form.controls;
	}

	removeDish(index: number) {
		this.f['orders'].value.splice(index, 1);
		this.f['orders'].setValue(this.f['orders'].value);
	}

	addDish() {
		const errors = this.errors();

		errors.clear();

		const typed = (this.selectedDishId ?? '').toString().trim();
		const dish = this.dishes().find((el) => el.id.toString() === typed || el.name === typed);

		if (!dish) {
			errors.set('order', 'Nie znaleziono dania o podanej nazwie lub identyfikatorze.');
		} else {
			const restaurantId = this.session.chosenRestaurant();

			this.checking.emit(true);

			const order = this.mapDishToOrder(dish);

			this.mealService.validateOrder(restaurantId, order).subscribe(
				() => {
					this.checking.emit(false);
					this.f['orders'].value.push({
						dishId: order.dishId,
						name: order.name,
						amount: order.amount,
						price: order.price,
						isNew: true,
					} as OrderInfo);
					this.f['orders'].setValue(this.f['orders'].value);

					this.selectedDishId = '';
					this.selectedDishAmount = null;
				},
				(error) => {
					if (ErrorUtility.isRejection(error)) {
						errors.set('order', ErrorUtility.reason(error, 'Nie udało się dodać dania.'));
					}

					this.checking.emit(false);
				},
			);
		}
	}

	mapDishToOrder(dish: DishListView): Order {
		return {
			dishId: dish.id,
			amount: this.selectedDishAmount,
			name: dish.name,
			price: dish.price * (this.selectedDishAmount ?? 0),
		} as Order;
	}
}
