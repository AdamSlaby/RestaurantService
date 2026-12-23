import { NgClass } from '@angular/common';
import { Component, inject, linkedSignal, signal, viewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus, faEye, faPenToSquare } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbInputDatepicker, NgbPagination, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { NgbDateToDateAdapter } from 'src/app/adapter/datepicker-date-adapter';
import { SortDirection } from 'src/app/model/sort-direction';

import { FormFieldSelectDirective } from '../../directive/form-field-select.directive';
import { withoutEmpty } from '../../forms/filters';
import { OrderShortInfo } from '../../model/order/order-short-info';
import { SortEvent } from '../../model/sort-event';
import { MoneyPipe } from '../../pipe/money.pipe';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { CalendarToggleComponent } from '../../shared/calendar-toggle/calendar-toggle.component';
import { SortableHeaderComponent } from '../../shared/sortable-header/sortable-header.component';
import { SessionStore } from '../../store/session.store';
import { HtmlUtility } from '../../utility/html-utility';
import { OrderInfoComponent } from '../order-info/order-info.component';
import { OrderPageStore } from './order-page.store';

/** The orders list's filters as typed; the id and the day are sent only once given. */
interface OrderFilterDraft {
	orderId: number | null;
	type: string;
	orderDate: Date | null;
	isCompleted: boolean | null;
}

const NO_FILTERS: OrderFilterDraft = { orderId: null, type: 'Online', orderDate: null, isCompleted: null };

@Component({
	selector: 'app-order-page',
	templateUrl: './order-page.component.html',
	providers: [OrderPageStore, { provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	imports: [
		MoneyPipe,
		TranslatePipe,
		CalendarToggleComponent,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		NgbInputDatepicker,
		FaIconComponent,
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
	protected faPlus = faPlus;
	protected faEye = faEye;
	protected faPenToSquare = faPenToSquare;
	private readonly filterDraft = signal<OrderFilterDraft>(NO_FILTERS);
	/** The filters as typed, applied by Szukaj. */
	protected readonly filters = form(this.filterDraft);
	protected selectedOrder: OrderShortInfo | 'Online' | 'Restaurant' = 'Online';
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
		this.showDetails('Online');
	}

	protected addRestaurantOrder(): void {
		this.showDetails('Restaurant');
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

	private showDetails(order: OrderShortInfo | 'Online' | 'Restaurant'): void {
		this.showOrderDetails.set(true);
		this.selectedOrder = order;
		setTimeout(() => {
			HtmlUtility.scrollIntoView('orderForm');
		}, 1);
	}
}
