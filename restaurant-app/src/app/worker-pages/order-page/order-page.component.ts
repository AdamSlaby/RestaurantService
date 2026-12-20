import { NgClass, CurrencyPipe } from '@angular/common';
import { Component, inject, linkedSignal, viewChildren } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus, faEye, faPenToSquare } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbInputDatepicker, NgbPagination, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';
import { SortDirection } from 'src/app/model/sort-direction';

import { NgbdSortableHeaderDirective } from '../../directive/ngbd-sortable-header.directive';
import { OrderShortInfo } from '../../model/order/order-short-info';
import { SortEvent } from '../../model/sort-event';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { SessionStore } from '../../store/session.store';
import { HtmlUtility } from '../../utility/html-utility';
import { OrderInfoComponent } from '../order-info/order-info.component';
import { OrderPageStore } from './order-page.store';

@Component({
	selector: 'app-order-page',
	templateUrl: './order-page.component.html',
	styleUrls: ['./order-page.component.scss'],
	providers: [OrderPageStore, { provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	imports: [
		ReactiveFormsModule,
		FormsModule,
		NgbInputDatepicker,
		FaIconComponent,
		NgbdSortableHeaderDirective,
		NgClass,
		NgbTooltip,
		NgbPagination,
		OrderInfoComponent,
		CurrencyPipe,
		ZonedTimePipe,
	],
})
export class OrderPageComponent {
	protected readonly store = inject(OrderPageStore);

	readonly headers = viewChildren(NgbdSortableHeaderDirective);
	faPlus = faPlus;
	faEye = faEye;
	faPenToSquare = faPenToSquare;
	chosenType = 'Online';
	chosenOrder?: number | null;
	chosenDate?: Date | null;
	isCompleted: boolean | null = null;
	selectedOrder: OrderShortInfo | 'Online' | 'Restaurant' = 'Online';
	/** Whether the details panel is open; it closes when another restaurant is chosen. */
	readonly showOrderDetails = linkedSignal({
		source: inject(SessionStore).chosenRestaurant,
		computation: () => false,
	});

	filterOrders() {
		this.store.search({
			orderId: this.chosenOrder,
			type: this.chosenType,
			orderDate: this.chosenDate,
			isCompleted: this.isCompleted,
		});
	}

	addOnlineOrder() {
		this.showDetails('Online');
	}

	addRestaurantOrder() {
		this.showDetails('Restaurant');
	}

	resetFilters() {
		this.chosenOrder = null;
		this.isCompleted = null;
		this.chosenDate = null;
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.reset(this.chosenType);
	}

	onSort($event: SortEvent) {
		this.headers()
			.filter((header) => header.sortable() !== $event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.store.sortBy($event);
	}

	editOrder(order: OrderShortInfo) {
		this.showDetails(order);
	}

	closeOrderDetails() {
		this.showOrderDetails.set(false);
	}

	private showDetails(order: OrderShortInfo | 'Online' | 'Restaurant'): void {
		this.showOrderDetails.set(true);
		this.selectedOrder = order;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('orderForm');
		}, 1);
	}
}
