import { CurrencyPipe, KeyValuePipe } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus, faBasketShopping } from '@fortawesome/free-solid-svg-icons';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { Order } from '../../../model/order/order';
import { BasketStore } from '../../../store/basket.store';

@Component({
	selector: 'app-basket',
	templateUrl: './basket.component.html',
	styleUrls: ['./basket.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, RouterLink, CurrencyPipe, KeyValuePipe],
})
export class BasketComponent implements OnInit {
	protected readonly store = inject(BasketStore);
	private router = inject(Router);

	readonly dishes = input.required<DishOrderView[]>();
	showFormBtn!: boolean;
	faMinus = faMinus;
	faPlus = faPlus;
	faBasketShopping = faBasketShopping;

	constructor() {
		const router = this.router;

		router.events.subscribe(() => {
			this.showFormBtn = !this.router.url.includes('order/customer');
		});
	}

	ngOnInit(): void {
		this.showFormBtn = !this.router.url.includes('order/customer');
	}

	addDish(order: Order) {
		this.store.addPortion(order.dishId);
	}

	removeDish(order: Order) {
		this.store.removePortion(order.dishId);
	}

	getDishById(id: number): DishOrderView {
		return this.dishes().filter((dish) => dish.id === id)[0];
	}
}
