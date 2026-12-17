import { NgIf } from '@angular/common';
import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMagnifyingGlass, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import {
	NgbNav,
	NgbNavItem,
	NgbNavItemRole,
	NgbNavLink,
	NgbNavLinkBase,
	NgbNavContent,
	NgbNavOutlet,
} from '@ng-bootstrap/ng-bootstrap/nav';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { BasketService } from '../../../service/basket.service';
import { OrderListComponent } from '../order-list/order-list.component';

@Component({
	selector: 'app-order-food',
	templateUrl: './order-food.component.html',
	styleUrls: ['./order-food.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [
		NgbNav,
		NgIf,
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
	showSearchInput = false;
	searchPhrase = '';
	faMagnifyingGlass = faMagnifyingGlass;
	faXmark = faXmark;
	activeId: any = 0;
	searchedDishes: DishOrderView[] = [];
	dishes: DishOrderView[] = [];

	constructor(
		private modalService: NgbModal,
		private basketService: BasketService,
	) {
		this.basketService.dishes$.subscribe((dishes) => {
			this.dishes = [...dishes];
			this.getDishesByType('Zupy');
		});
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
		this.basketService.addOrder(dish);
	}
}
