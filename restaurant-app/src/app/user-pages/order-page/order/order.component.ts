import { NgIf } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { NavigationStart, Router, RouterOutlet } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBasketShopping } from '@fortawesome/free-solid-svg-icons';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

import { MenuService } from 'src/app/service/menu.service';

import { DishOrderView } from '../../../model/dish/dish-order-view';
import { BasketService } from '../../../service/basket.service';
import { FooterComponent } from '../../common/footer/footer.component';
import { HeaderComponent } from '../../common/header/header.component';
import { TopicImageComponent } from '../../common/topic-image/topic-image.component';
import { BasketComponent } from '../basket/basket.component';

@Component({
	selector: 'app-order',
	templateUrl: './order.component.html',
	styleUrls: ['./order.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [
		HeaderComponent,
		TopicImageComponent,
		RouterOutlet,
		NgIf,
		BasketComponent,
		FaIconComponent,
		FooterComponent,
	],
})
export class OrderComponent implements OnInit, OnDestroy {
	orderImgUrl = 'assets/order_image.jpg';
	innerWidth!: number;
	innerHeight!: number;
	heightDif!: string;
	faBasketShopping = faBasketShopping;
	dishes!: DishOrderView[];
	private closeDialogsOnNavigation!: Subscription;

	constructor(
		private modalService: NgbModal,
		private basketService: BasketService,
		private menuService: MenuService,
		private router: Router,
	) {}

	ngOnInit(): void {
		this.closeDialogsOnNavigation = this.router.events
			.pipe(filter((event) => event instanceof NavigationStart))
			.subscribe(() => this.modalService.dismissAll());
		this.innerWidth = window.innerWidth;
		this.innerHeight = window.innerHeight;
		this.menuService.getDisheOrderViewsFromMenu().subscribe(
			(data) => {
				this.dishes = data;
				this.basketService.addDishes(this.dishes);
			},
			(error) => {
				console.error(error);
			},
		);
	}

	ngOnDestroy(): void {
		this.closeDialogsOnNavigation.unsubscribe();
	}

	open(content: any) {
		this.modalService.open(content, { ariaLabelledBy: 'modal-basic-title' });
	}

	@HostListener('window:resize')
	onResize() {
		this.innerWidth = window.innerWidth;
		this.innerHeight = window.innerHeight;
		this.setBasketHeight();
	}

	setBasketHeight() {
		this.heightDif = this.innerHeight + 'px';
	}
}
