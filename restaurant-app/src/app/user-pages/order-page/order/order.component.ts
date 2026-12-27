import { Component, OnDestroy, OnInit, inject, TemplateRef } from '@angular/core';
import { NavigationStart, Router, RouterOutlet } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBasketShopping } from '@fortawesome/free-solid-svg-icons';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';

import { BasketStore } from '../../../store/basket.store';
import { FooterComponent } from '../../common/footer/footer.component';
import { HeaderComponent } from '../../common/header/header.component';
import { TopicImageComponent } from '../../common/topic-image/topic-image.component';
import { BasketComponent } from '../basket/basket.component';

@Component({
	selector: 'app-order',
	templateUrl: './order.component.html',
	styleUrls: ['./order.component.scss'],
	imports: [
		TranslatePipe,
		HeaderComponent,
		TopicImageComponent,
		RouterOutlet,
		BasketComponent,
		FaIconComponent,
		FooterComponent,
	],
})
export class OrderComponent implements OnInit, OnDestroy {
	private modalService = inject(NgbModal);
	private basketStore = inject(BasketStore);
	private router = inject(Router);

	protected orderImgUrl = 'assets/order_image.jpg';
	protected faBasketShopping = faBasketShopping;
	private closeDialogsOnNavigation?: Subscription;

	public ngOnInit(): void {
		this.closeDialogsOnNavigation = this.router.events
			.pipe(filter((event) => event instanceof NavigationStart))
			.subscribe(() => this.modalService.dismissAll());
		this.basketStore.loadDishes();
		this.basketStore.loadDeliveryTerms();
	}

	public ngOnDestroy(): void {
		this.closeDialogsOnNavigation?.unsubscribe();
	}

	protected open(content: TemplateRef<unknown>): void {
		this.modalService.open(content, { ariaLabelledBy: 'modal-basic-title' });
	}
}
