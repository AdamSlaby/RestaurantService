import { ChangeDetectionStrategy, Component, effect, inject, untracked } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons';
import {
	NgbModal,
	NgbNav,
	NgbNavItem,
	NgbNavItemRole,
	NgbNavLink,
	NgbNavLinkBase,
	NgbNavContent,
	NgbNavOutlet,
} from '@ng-bootstrap/ng-bootstrap';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { BasketStore } from '../../../store/basket.store';
import { OrderListComponent } from '../order-list/order-list.component';

@Component({
	selector: 'app-order-food',
	templateUrl: './order-food.component.html',
	styleUrls: ['./order-food.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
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
	private modalService = inject(NgbModal);
	private basketStore = inject(BasketStore);

	showSearchInput = false;
	searchPhrase = '';
	faMagnifyingGlass = faMagnifyingGlass;
	faXmark = faXmark;
	activeId = 0;
	searchedDishes: DishOrderView[] = [];
	dishes: DishOrderView[] = [];

	constructor() {
		this.showDishesFromBasket();
	}

	onSearchClick() {
		this.showSearchInput = true;
	}

	onCloseClick() {
		this.showSearchInput = false;
		this.activeId = 0;
		this.getDishesByType('Zupy');
	}

	getDishesByType(type: string) {
		this.searchedDishes = this.dishes.filter((dish) => dish.type === type);
	}

	search() {
		if (this.searchPhrase.length > 2) {
			this.searchedDishes = this.dishes.filter((dish) =>
				dish.name.toLowerCase().includes(this.searchPhrase.toLowerCase()),
			);
		}
	}

	addOrder(dish: DishOrderView) {
		this.basketStore.addOrder(dish);
	}

	private showDishesFromBasket(): void {
		effect(() => {
			this.dishes = [...this.basketStore.dishes()];
			untracked(() => this.getDishesByType('Zupy'));
		});
	}
}
