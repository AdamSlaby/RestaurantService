import { CurrencyPipe, KeyValuePipe } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus, faBasketShopping } from '@fortawesome/free-solid-svg-icons';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { Order } from '../../../model/order/order';
import { BasketService } from '../../../service/basket.service';

@Component({
	selector: 'app-basket',
	templateUrl: './basket.component.html',
	styleUrls: ['./basket.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, RouterLink, CurrencyPipe, KeyValuePipe],
})
export class BasketComponent implements OnInit {
	private basketService = inject(BasketService);
	private router = inject(Router);

	readonly dishes = input.required<DishOrderView[]>();
	showFormBtn!: boolean;
	basket: Map<number, Order> = new Map<number, Order>();
	fullPrice!: number;
	minimalPrice!: number;
	deliveryFee = 5;
	faMinus = faMinus;
	faPlus = faPlus;
	faBasketShopping = faBasketShopping;

	constructor() {
		const router = this.router;

		this.basketService.basket$.subscribe((map) => {
			this.basket = new Map<number, Order>(map);
			this.setFullPrice();
		});
		router.events.subscribe(() => {
			this.showFormBtn = !this.router.url.includes('order/customer');
		});
	}

	ngOnInit(): void {
		this.minimalPrice = 30.0;
		this.showFormBtn = !this.router.url.includes('order/customer');
	}

	addDish(order: Order) {
		const price = order.price / order.amount;

		order.amount++;
		order.price += price;
		this.setFullPrice();
		this.basketService.addOrders(this.basket);
	}

	removeDish(order: Order) {
		if (order.amount === 1) {
			this.basket.delete(order.dishId);
		} else {
			const price = order.price / order.amount;

			order.amount--;
			order.price -= price;
		}

		this.setFullPrice();
		this.basketService.addOrders(this.basket);
	}

	getDishById(id: number): DishOrderView {
		return this.dishes().filter((dish) => dish.id === id)[0];
	}

	setFullPrice() {
		let sum = 0;

		for (const order of this.basket.values()) {
			sum += order.price;
		}

		this.fullPrice = sum + this.deliveryFee;
	}
}
