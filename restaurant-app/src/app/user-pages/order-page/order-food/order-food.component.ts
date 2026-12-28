import { Component, inject, signal } from '@angular/core';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons';
import {
	NgbNav,
	NgbNavItem,
	NgbNavItemRole,
	NgbNavLink,
	NgbNavLinkBase,
	NgbNavContent,
	NgbNavOutlet,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { textOf } from '../../../forms/filters';
import { OrderListComponent } from '../order-list/order-list.component';
import { OrderFoodStore } from './order-food.store';

@Component({
	selector: 'app-order-food',
	templateUrl: './order-food.component.html',
	styleUrls: ['./order-food.component.scss'],
	providers: [OrderFoodStore],
	imports: [
		TranslatePipe,
		NgbNav,
		FaIconComponent,
		NgbNavItem,
		NgbNavItemRole,
		NgbNavLink,
		NgbNavLinkBase,
		NgbNavContent,
		OrderListComponent,
		NgbNavOutlet,
	],
})
export class OrderFoodComponent {
	protected readonly store = inject(OrderFoodStore);

	protected readonly showSearchInput = signal(false);
	protected searchPhrase = '';
	protected readonly textOf = textOf;
	protected faMagnifyingGlass = faMagnifyingGlass;
	protected faXmark = faXmark;

	protected onSearchClick(): void {
		this.showSearchInput.set(true);
	}

	protected onCloseClick(): void {
		this.showSearchInput.set(false);
		this.searchPhrase = '';
		this.store.clearSearch();
	}

	protected search(): void {
		this.store.search(this.searchPhrase);
	}
}
