import { CurrencyPipe } from '@angular/common';
import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { OrderFoodStore } from '../order-food/order-food.store';
import { OrderListStore } from './order-list.store';

@Component({
	selector: 'app-order-list',
	templateUrl: './order-list.component.html',
	styleUrls: ['./order-list.component.scss'],
	providers: [OrderListStore],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, CurrencyPipe],
})
export class OrderListComponent {
	protected readonly store = inject(OrderListStore);
	protected readonly food = inject(OrderFoodStore);

	readonly dishes = input.required<DishOrderView[]>();
	faMinus = faMinus;
	faPlus = faPlus;
}
