import { Component, inject, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { numberOf, textOf } from '../../forms/filters';
import { OrderInfo } from '../../model/order/order-info';
import { MoneyPipe } from '../../pipe/money.pipe';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { ListStateComponent } from '../../shared/list-state/list-state.component';
import { dishCheckOf, OrderInfoStore } from '../order-info/order-info.store';

/** An order's dishes, kept in the parent form's `orders` field, with the row that adds a dish after a stock check. */
@Component({
	selector: 'app-order-dishes',
	templateUrl: './order-dishes.component.html',
	styleUrls: ['./order-dishes.component.scss'],
	imports: [MoneyPipe, TranslatePipe, FieldErrorsComponent, ListStateComponent, FaIconComponent, NgbTooltip],
})
export class OrderDishesComponent {
	protected readonly store = inject(OrderInfoStore);

	public readonly orders = input.required<FieldTree<OrderInfo[]>>();
	public readonly removable = input.required<boolean>();
	public readonly addable = input.required<boolean>();
	public readonly listId = input.required<string>();

	protected faXmark = faXmark;
	protected selectedDishId = '';
	protected selectedDishAmount: number | null = null;
	protected readonly textOf = textOf;
	protected readonly numberOf = numberOf;

	protected removeDish(index: number): void {
		this.orders()().value.update((rows) => rows.filter((_row, position) => position !== index));
		this.store.dishesChanged();
	}

	protected async addDish(): Promise<void> {
		const typed = (this.selectedDishId ?? '').toString().trim();
		const dish = this.store
			.dishes()
			.find((candidate) => candidate.id.toString() === typed || candidate.name === typed);

		if (!dish) {
			this.store.dishNotFound();

			return;
		}

		const check = dishCheckOf(dish, this.selectedDishAmount);

		if (await this.store.checkDish(check)) {
			this.orders()().value.update((rows) => [...rows, { ...check, amount: check.amount ?? 0, isNew: true }]);
			this.selectedDishId = '';
			this.selectedDishAmount = null;
		}
	}
}
