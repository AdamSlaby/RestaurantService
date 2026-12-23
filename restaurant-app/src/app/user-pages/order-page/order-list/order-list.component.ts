import { Component, inject, input } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';
import { TranslatePipe } from '@ngx-translate/core';

import { MessageTextPipe } from '../../../i18n/message-text.pipe';
import { DishOrderView } from '../../../model/dish/dish-order-view';
import { MoneyPipe } from '../../../pipe/money.pipe';
import { OrderFoodStore } from '../order-food/order-food.store';
import { OrderListStore } from './order-list.store';

@Component({
	selector: 'app-order-list',
	templateUrl: './order-list.component.html',
	styleUrls: ['./order-list.component.scss'],
	providers: [OrderListStore],
	imports: [MoneyPipe, MessageTextPipe, TranslatePipe, FaIconComponent],
})
export class OrderListComponent {
	protected readonly store = inject(OrderListStore);
	protected readonly food = inject(OrderFoodStore);

	public readonly dishes = input.required<DishOrderView[]>();
	protected faMinus = faMinus;
	protected faPlus = faPlus;
}
