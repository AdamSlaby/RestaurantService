import { NgIf, NgFor, NgClass, CurrencyPipe } from '@angular/common';
import { Component, OnInit, QueryList, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus, faEye, faPenToSquare } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter } from '@ng-bootstrap/ng-bootstrap';
import { NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap/datepicker';
import { NgbPagination } from '@ng-bootstrap/ng-bootstrap/pagination';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap/tooltip';

import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';
import { NgbdSortableHeaderDirective } from 'src/app/directive/ngbd-sortable-header.directive';
import { OrderFilters } from 'src/app/model/order/order-filters';
import { SortDirection } from 'src/app/model/sort-direction';
import { OrderService } from 'src/app/service/order.service';

import { NgbdSortableHeaderDirective as NgbdSortableHeaderDirective_1 } from '../../directive/ngbd-sortable-header.directive';
import { OrderListView } from '../../model/order/order-list-view';
import { OrderShortInfo } from '../../model/order/order-short-info';
import { SortEvent } from '../../model/sort-event';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { chosenRestaurantId } from '../../utility/chosen-restaurant';
import { HtmlUtility } from '../../utility/html-utility';
import { OrderInfoComponent } from '../order-info/order-info.component';

@Component({
	selector: 'app-order-page',
	templateUrl: './order-page.component.html',
	styleUrls: ['./order-page.component.scss'],
	providers: [{ provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [
		ReactiveFormsModule,
		FormsModule,
		NgbInputDatepicker,
		FaIconComponent,
		NgIf,
		NgbdSortableHeaderDirective_1,
		NgFor,
		NgClass,
		NgbTooltip,
		NgbPagination,
		OrderInfoComponent,
		CurrencyPipe,
		ZonedTimePipe,
	],
})
export class OrderPageComponent implements OnInit {
	@ViewChildren(NgbdSortableHeaderDirective) headers!: QueryList<NgbdSortableHeaderDirective>;
	faPlus = faPlus;
	faEye = faEye;
	faPenToSquare = faPenToSquare;
	pageNr!: number;
	previousPage!: number;
	now!: Date;
	chosenType = 'Online';
	chosenOrder!: any;
	chosenDate!: any;
	isCompleted: any = null;
	selectedOrder!: OrderShortInfo | any;
	showOrderDetails = false;
	orderList!: OrderListView;
	restaurantChosen = chosenRestaurantId() !== null;
	sortEvent: SortEvent | null = null;

	constructor(private orderService: OrderService) {}

	ngOnInit(): void {
		this.now = new Date();
		this.pageNr = 1;
		this.previousPage = 1;
		this.getOrderList(this.filters);
	}

	getOrderList(filters: OrderFilters) {
		this.orderService.getOrderList(filters).subscribe(
			(data) => {
				this.orderList = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	filterOrders() {
		this.pageNr = 1;
		this.previousPage = 1;

		const filters = this.filters;

		filters.pageNr = 0;
		this.getOrderList(filters);
	}

	addOnlineOrder() {
		this.showOrderDetails = true;
		this.selectedOrder = 'Online';
		setTimeout(() => {
			HtmlUtility.scrollIntoView('orderForm');
		}, 1);
	}

	addRestaurantOrder() {
		this.showOrderDetails = true;
		this.selectedOrder = 'Restaurant';
		setTimeout(() => {
			HtmlUtility.scrollIntoView('orderForm');
		}, 1);
	}

	resetFilters() {
		this.chosenOrder = null;
		this.isCompleted = null;
		this.chosenDate = null;
		this.pageNr = 1;
		this.previousPage = 1;
		this.sortEvent = null;
		this.headers.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.getOrderList(this.filters);
	}

	onSort($event: SortEvent) {
		this.headers
			.filter((header) => header.sortable !== $event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.sortEvent = $event;
		this.getOrderList(this.filters);
	}

	editOrder(order: OrderShortInfo) {
		this.showOrderDetails = true;
		this.selectedOrder = order;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('orderForm');
		}, 1);
	}

	loadPage(page: number) {
		const filters = this.filters;

		filters.pageNr = page - 1;

		if (this.previousPage !== this.pageNr) {
			this.orderService.getOrderList(filters).subscribe(
				(data) => {
					this.previousPage = this.pageNr;
					this.pageNr = page;
					this.orderList = data;
				},
				(error) => {
					console.error(error);
				},
			);
		}
	}

	closeOrderDetails() {
		this.showOrderDetails = false;
	}

	get filters() {
		return {
			restaurantId: chosenRestaurantId(),
			orderId: this.chosenOrder,
			isCompleted: this.isCompleted,
			orderDate: this.chosenDate,
			type: this.chosenType,
			sortEvent: this.sortEvent,
			pageNr: this.pageNr - 1,
		} as OrderFilters;
	}
}
