import { CurrencyPipe } from '@angular/common';
import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { FormGroupDirective, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { OrderInfo } from '../../model/order/order-info';
import { dishCheckOf, OrderInfoStore } from '../order-info/order-info.store';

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
	protected readonly store = inject(OrderInfoStore);

	public readonly removable = input.required<boolean>();
	public readonly addable = input.required<boolean>();
	public readonly listId = input.required<string>();

	protected faXmark = faXmark;
	protected selectedDishId = '';
	protected selectedDishAmount: number | null = null;

	protected get f() {
		return this.form.form.controls;
	}

	protected removeDish(index: number): void {
		const rows: OrderInfo[] = this.f['orders'].value;

		this.f['orders'].setValue(rows.filter((_row, position) => position !== index));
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
			const rows: OrderInfo[] = this.f['orders'].value;

			this.f['orders'].setValue([...rows, { ...check, amount: check.amount ?? 0, isNew: true }]);
			this.selectedDishId = '';
			this.selectedDishAmount = null;
		}
	}
}
