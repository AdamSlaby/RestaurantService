import { KeyValuePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus, faBasketShopping } from '@fortawesome/free-solid-svg-icons';
import { TranslatePipe } from '@ngx-translate/core';
import { map } from 'rxjs';

import { Order } from '../../../model/order/order';
import { MoneyPipe } from '../../../pipe/money.pipe';
import { BasketStore } from '../../../store/basket.store';

@Component({
	selector: 'app-basket',
	templateUrl: './basket.component.html',
	styleUrls: ['./basket.component.scss'],
	imports: [MoneyPipe, TranslatePipe, FaIconComponent, RouterLink, KeyValuePipe],
})
export class BasketComponent {
	protected readonly store = inject(BasketStore);
	private router = inject(Router);

	/** "Przejdź do kasy" is offered everywhere but on the order form itself. */
	protected readonly showFormBtn = toSignal(this.router.events.pipe(map(() => this.notOnOrderForm())), {
		initialValue: this.notOnOrderForm(),
	});
	protected faMinus = faMinus;
	protected faPlus = faPlus;
	protected faBasketShopping = faBasketShopping;

	protected addDish(order: Order): void {
		this.store.addPortion(order.dishId);
	}

	protected removeDish(order: Order): void {
		this.store.removePortion(order.dishId);
	}

	private notOnOrderForm(): boolean {
		return !this.router.url.includes('order/customer');
	}
}
