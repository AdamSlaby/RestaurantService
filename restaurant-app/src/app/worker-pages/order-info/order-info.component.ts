import { Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { apply, disabled, email, form, FormField, FormRoot, min, required, validate } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCartShopping, faXmark } from '@fortawesome/free-solid-svg-icons';
import { TranslatePipe } from '@ngx-translate/core';

import { BusyDirective } from '../../directive/busy.directive';
import { FormFieldSelectDirective } from '../../directive/form-field-select.directive';
import { addressSchema } from '../../forms/address-schema';
import { requiredMatching } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { hasVisibleErrors } from '../../forms/visible-errors';
import { OrderType } from '../../model/order-type';
import { OnlineOrderInfo } from '../../model/order/online-order-info';
import { OrderInfo } from '../../model/order/order-info';
import { PAYMENT_METHOD_LABELS, PaymentMethod } from '../../model/payment-method';
import { RegexPattern } from '../../model/regex-pattern';
import { MoneyPipe } from '../../pipe/money.pipe';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { OrderCustomerComponent } from '../order-customer/order-customer.component';
import { OrderDishesComponent } from '../order-dishes/order-dishes.component';
import { OnlineOrderDraft, OrderInfoStore, RestaurantOrderDraft, ShownOrder } from './order-info.store';

/** A new online order: nothing filled in, paid in cash. */
const EMPTY_ONLINE_ORDER: OnlineOrderDraft = {
	name: '',
	surname: '',
	email: '',
	phoneNr: '',
	address: { city: '', street: '', houseNr: '', flatNr: '', postcode: '' },
	floor: null,
	paymentMethod: PaymentMethod.CASH,
	orders: [],
};

/** A new restaurant order: no table, no dishes. */
const EMPTY_RESTAURANT_ORDER: RestaurantOrderDraft = { orders: [], tableId: null };

const NO_DISHES = 'orders.dishes.required';
const NO_TABLE = 'orders.info.table.required';

/** The online order loaded from the backend, as the form holds it. */
function onlineDraftOf(order: OnlineOrderInfo): OnlineOrderDraft {
	return {
		name: order.name,
		surname: order.surname,
		email: order.email,
		phoneNr: order.phoneNr,
		address: order.address,
		floor: order.floor,
		paymentMethod: order.paymentMethod,
		orders: order.orders,
	};
}

/** A list of dishes that must not be empty; signal forms' `required` does not count an empty list as empty. */
function notEmpty(rows: OrderInfo[]): { kind: string; message: string } | undefined {
	return rows.length === 0 ? { kind: 'required', message: NO_DISHES } : undefined;
}

@Component({
	selector: 'app-order-info',
	templateUrl: './order-info.component.html',
	providers: [OrderInfoStore],
	imports: [
		BusyDirective,
		MoneyPipe,
		TranslatePipe,
		FieldErrorsComponent,
		FaIconComponent,
		FormRoot,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		ZonedTimePipe,
		OrderCustomerComponent,
		OrderDishesComponent,
	],
})
export class OrderInfoComponent {
	protected readonly store = inject(OrderInfoStore);
	protected readonly hasVisibleErrors = hasVisibleErrors;

	public readonly order = input.required<ShownOrder>();
	public readonly closeOrderDetails = output<void>();
	public readonly saved = output<void>();
	protected faXmark = faXmark;
	protected readonly paymentLabels = PAYMENT_METHOD_LABELS;
	protected faCartShopping = faCartShopping;

	private readonly onlineDraft = signal<OnlineOrderDraft>(EMPTY_ONLINE_ORDER);
	protected readonly onlineOrderForm = form(
		this.onlineDraft,
		(path) => {
			disabled(path, { when: () => this.store.completed() });
			requiredMatching(path.name, RegexPattern.NAME, {
				required: 'orders.customer.name.required',
				invalid: 'orders.customer.name.invalid',
				tooLong: { max: 32, message: 'orders.customer.name.tooLong' },
			});
			requiredMatching(path.surname, RegexPattern.NAME, {
				required: 'orders.customer.surname.required',
				invalid: 'orders.customer.surname.invalid',
				tooLong: { max: 32, message: 'orders.customer.surname.tooLong' },
			});
			required(path.email, { message: 'orders.customer.emailField.required' });
			email(path.email, { message: 'orders.customer.emailField.invalid' });
			requiredMatching(path.phoneNr, RegexPattern.PHONE, {
				required: 'orders.customer.phoneNumber.required',
				invalid: 'orders.customer.phoneNumber.invalid',
			});
			apply(path.address, addressSchema);
			validate(path.orders, ({ value }) => notEmpty(value()));
		},
		{
			submission: {
				action: async (field) => {
					if (await this.store.placeOnline(field().value())) {
						field().reset(EMPTY_ONLINE_ORDER);
						this.saved.emit();

						return undefined;
					}

					return serverErrors(
						this.store.errors(),
						{
							name: field.name,
							surname: field.surname,
							email: field.email,
							phoneNr: field.phoneNr,
							floor: field.floor,
							'address.city': field.address.city,
							'address.street': field.address.street,
							'address.houseNr': field.address.houseNr,
							'address.flatNr': field.address.flatNr,
							'address.postcode': field.address.postcode,
							orders: field.orders,
						},
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	private readonly restaurantDraft = signal<RestaurantOrderDraft>(EMPTY_RESTAURANT_ORDER);
	protected readonly restaurantOrderForm = form(
		this.restaurantDraft,
		(path) => {
			disabled(path, { when: () => this.store.completed() });
			required(path.tableId, { message: NO_TABLE });
			min(path.tableId, 1, { message: NO_TABLE });
			validate(path.orders, ({ value }) => notEmpty(value()));
		},
		{
			submission: {
				action: async (field) => {
					const isNew = this.store.isNew();

					if (await this.store.saveRestaurant(field().value())) {
						if (isNew) {
							field().reset(EMPTY_RESTAURANT_ORDER);
						} else {
							field.orders().value.update((rows) => rows.map((row) => ({ ...row, isNew: false })));
							field().reset();
						}

						this.saved.emit();

						return undefined;
					}

					return serverErrors(this.store.errors(), { tableId: field.tableId, orders: field.orders }, field);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	constructor() {
		this.store.show(this.order);
		this.emptyFormForNewOrder();
		this.fillOnlineFormWithLoadedOrder();
		this.fillRestaurantFormWithLoadedOrder();
	}

	protected closeComponent(): void {
		this.closeOrderDetails.emit();
	}

	private emptyFormForNewOrder(): void {
		effect(() => {
			const shown = this.store.shown();

			untracked(() => {
				if (shown === OrderType.ONLINE) {
					this.onlineOrderForm().reset(EMPTY_ONLINE_ORDER);
				} else if (shown === OrderType.RESTAURANT) {
					this.restaurantOrderForm().reset(EMPTY_RESTAURANT_ORDER);
				}
			});
		});
	}

	private fillOnlineFormWithLoadedOrder(): void {
		effect(() => {
			const order = this.store.onlineOrder();

			if (order) {
				untracked(() => this.onlineOrderForm().reset(onlineDraftOf(order)));
			}
		});
	}

	private fillRestaurantFormWithLoadedOrder(): void {
		effect(() => {
			const order = this.store.restaurantOrder();

			if (order) {
				untracked(() => this.restaurantOrderForm().reset({ orders: order.orders, tableId: order.tableId }));
			}
		});
	}
}
