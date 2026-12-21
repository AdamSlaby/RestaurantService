import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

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

import { OrderListComponent } from '../order-list/order-list.component';
import { OrderFoodStore } from './order-food.store';

@Component({
	selector: 'app-order-food',
	templateUrl: './order-food.component.html',
	styleUrls: ['./order-food.component.scss'],
	providers: [OrderFoodStore],
	imports: [
		NgbNav,
		FaIconComponent,
		NgbNavItem,
		NgbNavItemRole,
		NgbNavLink,
		NgbNavLinkBase,
		NgbNavContent,
		OrderListComponent,
		ReactiveFormsModule,
		FormsModule,
		NgbNavOutlet,
	],
})
export class OrderFoodComponent {
	protected readonly store = inject(OrderFoodStore);

	protected readonly showSearchInput = signal(false);
	protected searchPhrase = '';
	protected faMagnifyingGlass = faMagnifyingGlass;
	protected faXmark = faXmark;

	protected onSearchClick(): void {
		this.showSearchInput.set(true);
	}

	protected onCloseClick(): void {
		this.showSearchInput.set(false);
		this.store.clearSearch();
	}

	protected search(): void {
		this.store.search(this.searchPhrase);
	}
}
