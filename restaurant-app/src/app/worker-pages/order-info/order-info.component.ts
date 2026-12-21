import { CurrencyPipe } from '@angular/common';
import { Component, effect, inject, input, output, untracked, viewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCartShopping, faXmark } from '@fortawesome/free-solid-svg-icons';

import { OrderInfo } from '../../model/order/order-info';
import { PaymentMethod } from '../../model/payment-method';
import { RegexPattern } from '../../model/regex-pattern';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { OrderCustomerComponent } from '../order-customer/order-customer.component';
import { OrderDishesComponent } from '../order-dishes/order-dishes.component';
import { OrderInfoStore, ShownOrder } from './order-info.store';

@Component({
	selector: 'app-order-info',
	templateUrl: './order-info.component.html',
	styleUrls: ['./order-info.component.scss'],
	providers: [OrderInfoStore],
	imports: [
		FaIconComponent,
		ReactiveFormsModule,
		CurrencyPipe,
		ZonedTimePipe,
		OrderCustomerComponent,
		OrderDishesComponent,
	],
})
export class OrderInfoComponent {
	protected readonly store = inject(OrderInfoStore);
	private fb = inject(FormBuilder);

	private readonly onlineForm = viewChild<FormGroupDirective>('form');
	private readonly restaurantForm = viewChild<FormGroupDirective>('form2');
	public readonly order = input.required<ShownOrder>();
	public readonly closeOrderDetails = output<void>();
	public readonly saved = output<void>();
	protected faXmark = faXmark;
	protected faCartShopping = faCartShopping;
	protected onlineOrderForm = this.fb.group({
		firstName: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.NAME)]),
		surname: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.SURNAME)]),
		email: this.fb.nonNullable.control('', [Validators.required, Validators.email]),
		phoneNumber: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.PHONE)]),
		city: this.fb.nonNullable.control('', [Validators.required]),
		street: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.STREET)]),
		houseNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]),
		flatNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]),
		postcode: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.POSTCODE)]),
		floor: this.fb.control<number | '' | null>(''),
		paymentMethod: this.fb.nonNullable.control(PaymentMethod.CASH, [Validators.required]),
		orders: this.fb.nonNullable.control<OrderInfo[]>([], [Validators.required]),
	});
	protected restaurantOrderForm = this.fb.group({
		orders: this.fb.nonNullable.control<OrderInfo[]>([], [Validators.required]),
		tableId: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
	});

	constructor() {
		this.store.show(this.order);
		this.emptyFormForNewOrder();
		this.lockFormOfCompletedOrder();
		this.fillOnlineFormWithLoadedOrder();
		this.fillRestaurantFormWithLoadedOrder();
	}

	protected get fo() {
		return this.onlineOrderForm.controls;
	}

	protected get fr() {
		return this.restaurantOrderForm.controls;
	}

	protected closeComponent(): void {
		this.closeOrderDetails.emit();
	}

	protected async onOnlineOrderFormSubmit(): Promise<void> {
		if (await this.store.placeOnline(this.onlineOrderForm.getRawValue())) {
			this.emptyOnlineForm();
			this.saved.emit();
		} else {
			this.onlineOrderForm.markAsPristine();
		}
	}

	protected async onRestaurantOrderFormSubmit(): Promise<void> {
		const isNew = this.store.isNew();

		if (await this.store.saveRestaurant(this.restaurantOrderForm.getRawValue())) {
			if (isNew) {
				this.emptyRestaurantForm();
			} else {
				this.fr.orders.setValue(this.fr.orders.value.map((row) => ({ ...row, isNew: false })));
			}

			this.saved.emit();
		} else {
			this.restaurantOrderForm.markAsPristine();
		}
	}

	private emptyOnlineForm(): void {
		const directive = this.onlineForm();

		if (directive?.form) {
			directive.resetForm();
		}

		this.onlineOrderForm.reset({ paymentMethod: PaymentMethod.CASH, orders: [] });
	}

	private emptyRestaurantForm(): void {
		const directive = this.restaurantForm();

		if (directive?.form) {
			directive.resetForm();
		}

		this.restaurantOrderForm.reset({ orders: [], tableId: null });
	}

	private emptyFormForNewOrder(): void {
		effect(() => {
			const shown = this.store.shown();

			untracked(() => {
				if (shown === 'Online') {
					this.emptyOnlineForm();
				} else if (shown === 'Restaurant') {
					this.emptyRestaurantForm();
				}
			});
		});
	}

	private lockFormOfCompletedOrder(): void {
		effect(() => {
			const completed = this.store.completed();
			const online = this.store.isOnline();

			untracked(() => {
				this.onlineOrderForm.enable();
				this.restaurantOrderForm.enable();

				if (completed) {
					(online ? this.onlineOrderForm : this.restaurantOrderForm).disable();
				}
			});
		});
	}

	private fillOnlineFormWithLoadedOrder(): void {
		effect(() => {
			const order = this.store.onlineOrder();

			if (order) {
				untracked(() =>
					this.onlineOrderForm.patchValue({
						firstName: order.name,
						surname: order.surname,
						email: order.email,
						phoneNumber: order.phoneNr,
						city: order.address.city,
						street: order.address.street,
						houseNr: order.address.houseNr,
						flatNr: order.address.flatNr,
						postcode: order.address.postcode,
						floor: order.floor,
						paymentMethod: order.paymentMethod,
						orders: order.orders,
					}),
				);
			}
		});
	}

	private fillRestaurantFormWithLoadedOrder(): void {
		effect(() => {
			const order = this.store.restaurantOrder();

			if (order) {
				untracked(() =>
					this.restaurantOrderForm.patchValue({
						orders: order.orders,
						tableId: order.tableId,
					}),
				);
			}
		});
	}
}
