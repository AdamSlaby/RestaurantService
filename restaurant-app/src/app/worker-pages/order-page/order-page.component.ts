import { NgClass } from '@angular/common';
import { Component, inject, linkedSignal, signal, viewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus, faEye, faPenToSquare, faReceipt } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbInputDatepicker, NgbPagination, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { NgbPlainDateAdapter } from 'src/app/adapter/datepicker-adapter';
import { SortDirection } from 'src/app/model/sort-direction';

import { FormFieldSelectDirective } from '../../directive/form-field-select.directive';
import { withoutEmpty } from '../../forms/filters';
import { ORDER_TYPE_LABELS, OrderType } from '../../model/order-type';
import { OrderShortInfo } from '../../model/order/order-short-info';
import { SortEvent } from '../../model/sort-event';
import { MoneyPipe } from '../../pipe/money.pipe';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { CalendarToggleComponent } from '../../shared/calendar-toggle/calendar-toggle.component';
import { ListStateComponent } from '../../shared/list-state/list-state.component';
import { SortableHeaderComponent } from '../../shared/sortable-header/sortable-header.component';
import { SessionStore } from '../../store/session.store';
import { HtmlUtility } from '../../utility/html-utility';
import { OrderInfoComponent } from '../order-info/order-info.component';
import { ShownOrder } from '../order-info/order-info.store';
import { OrderPageStore } from './order-page.store';

/** The orders list's filters as typed; the id and the day are sent only once given. */
interface OrderFilterDraft {
	orderId: number | null;
	type: OrderType;
	orderDate: Temporal.PlainDate | null;
	isCompleted: boolean | null;
}

const NO_FILTERS: OrderFilterDraft = { orderId: null, type: OrderType.ONLINE, orderDate: null, isCompleted: null };

@Component({
	selector: 'app-order-page',
	templateUrl: './order-page.component.html',
	providers: [OrderPageStore, { provide: NgbDateAdapter, useClass: NgbPlainDateAdapter }],
	imports: [
		MoneyPipe,
		TranslatePipe,
		CalendarToggleComponent,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		NgbInputDatepicker,
		FaIconComponent,
		ListStateComponent,
		SortableHeaderComponent,
		NgClass,
		NgbTooltip,
		NgbPagination,
		OrderInfoComponent,
		ZonedTimePipe,
	],
})
export class OrderPageComponent {
	protected readonly store = inject(OrderPageStore);

	private readonly headers = viewChildren(SortableHeaderComponent);
	protected readonly orderType = OrderType;
	protected readonly orderTypeLabels = ORDER_TYPE_LABELS;
	protected faPlus = faPlus;
	protected faEye = faEye;
	protected readonly faReceipt = faReceipt;
	protected faPenToSquare = faPenToSquare;
	private readonly filterDraft = signal<OrderFilterDraft>(NO_FILTERS);
	/** The filters as typed, applied by Szukaj. */
	protected readonly filters = form(this.filterDraft);
	protected selectedOrder: ShownOrder = OrderType.ONLINE;
	/** Whether the details panel is open; it closes when another restaurant is chosen. */
	protected readonly showOrderDetails = linkedSignal({
		source: inject(SessionStore).chosenRestaurant,
		computation: () => false,
	});

	protected filterOrders(): void {
		const { orderId, type, orderDate, isCompleted } = this.filters().value();

		this.store.search({ ...withoutEmpty({ orderId, orderDate }), type, isCompleted });
	}

	protected addOnlineOrder(): void {
		this.showDetails(OrderType.ONLINE);
	}

	protected addRestaurantOrder(): void {
		this.showDetails(OrderType.RESTAURANT);
	}

	protected resetFilters(): void {
		const { type } = this.filters().value();

		this.filters().reset({ ...NO_FILTERS, type });
		this.headers().forEach((header) => header.direction.set(SortDirection.EMPTY));
		this.store.reset(type);
	}

	protected onSort($event: SortEvent): void {
		this.headers()
			.filter((header) => header.appSortable() !== $event.column)
			.forEach((header) => header.direction.set(SortDirection.EMPTY));
		this.store.sortBy($event);
	}

	protected editOrder(order: OrderShortInfo): void {
		this.showDetails(order);
	}

	protected closeOrderDetails(): void {
		this.showOrderDetails.set(false);
	}

	private showDetails(order: ShownOrder): void {
		this.showOrderDetails.set(true);
		this.selectedOrder = order;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('orderForm');
		}, 1);
	}
}
