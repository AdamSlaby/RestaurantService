import { CurrencyPipe, KeyValuePipe } from '@angular/common';
import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus, faBasketShopping } from '@fortawesome/free-solid-svg-icons';
import { map } from 'rxjs';

import { Order } from '../../../model/order/order';
import { BasketStore } from '../../../store/basket.store';

@Component({
	selector: 'app-basket',
	templateUrl: './basket.component.html',
	styleUrls: ['./basket.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, RouterLink, CurrencyPipe, KeyValuePipe],
})
export class BasketComponent {
	protected readonly store = inject(BasketStore);
	private router = inject(Router);

	/** "Przejdź do kasy" is offered everywhere but on the order form itself. */
	readonly showFormBtn = toSignal(this.router.events.pipe(map(() => this.notOnOrderForm())), {
		initialValue: this.notOnOrderForm(),
	});
	faMinus = faMinus;
	faPlus = faPlus;
	faBasketShopping = faBasketShopping;

	addDish(order: Order) {
		this.store.addPortion(order.dishId);
	}

	removeDish(order: Order) {
		this.store.removePortion(order.dishId);
	}

	private notOnOrderForm(): boolean {
		return !this.router.url.includes('order/customer');
	}
}
