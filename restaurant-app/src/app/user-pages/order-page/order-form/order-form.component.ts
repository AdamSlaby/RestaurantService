import { NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, OnInit, ViewChild, ChangeDetectionStrategy, inject } from '@angular/core';
import { UntypedFormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPaypal } from '@fortawesome/free-brands-svg-icons';
import { faCreditCard, faMoneyBill1Wave } from '@fortawesome/free-solid-svg-icons';

import { OrderService } from 'src/app/service/order.service';
import { PaymentService } from 'src/app/service/payment.service';
import { RestaurantService } from 'src/app/service/restaurant.service';

import { OnlineOrder } from '../../../model/order/online-order';
import { Order } from '../../../model/order/order';
import { PaymentMethod } from '../../../model/payment-method';
import { RegexPattern } from '../../../model/regex-pattern';
import { BasketService } from '../../../service/basket.service';
import { PageNavigation } from '../../../service/page-navigation';

const FORM_FIELDS_BY_BACKEND_FIELD: Record<string, string> = {
	phoneNr: 'phoneNumber',
	'address.city': 'city',
	'address.street': 'street',
	'address.houseNr': 'houseNr',
	'address.flatNr': 'flatNr',
	'address.postcode': 'postcode',
};

const PAYMENT_ERROR = 'Nie udało się przejść do płatności. Spróbuj ponownie.';

@Component({
	selector: 'app-order-form',
	templateUrl: './order-form.component.html',
	styleUrls: ['./order-form.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [ReactiveFormsModule, NgClass, FaIconComponent, RouterLink],
})
export class OrderFormComponent implements OnInit, AfterViewInit {
	private fb = inject(UntypedFormBuilder);
	private route = inject(ActivatedRoute);
	private basketService = inject(BasketService);
	private orderService = inject(OrderService);
	private restaurantService = inject(RestaurantService);
	private paymentService = inject(PaymentService);
	private pageNavigation = inject(PageNavigation);

	errors: Map<string, string> = new Map<string, string>();
	paymentError: string | null = null;
	acceptedOrderId: number | null = null;
	@ViewChild(FormGroupDirective) formDirective!: FormGroupDirective;
	faMoneyBill1Wave = faMoneyBill1Wave;
	payment = PaymentMethod;
	faCreditCard = faCreditCard;
	faPaypal = faPaypal;
	loading = false;
	isSuccessful = true;
	availableCities: string[] = [];
	orderForm = this.fb.group({
		firstName: ['', [Validators.required, Validators.pattern(RegexPattern.NAME)]],
		surname: ['', [Validators.required, Validators.pattern(RegexPattern.SURNAME)]],
		email: ['', [Validators.required, Validators.email]],
		phoneNumber: ['', [Validators.required, Validators.pattern(RegexPattern.PHONE)]],
		city: ['', [Validators.required]],
		street: ['', [Validators.required, Validators.pattern(RegexPattern.STREET)]],
		houseNr: ['', [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]],
		flatNr: ['', [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]],
		postcode: ['', [Validators.required, Validators.pattern(RegexPattern.POSTCODE)]],
		floor: [''],
		paymentMethod: [this.payment.PAYPAL, [Validators.required]],
	});

	ngOnInit(): void {
		const restaurantId = sessionStorage.getItem('restaurantId');

		this.restaurantService.getRestaurantShortInfo(restaurantId).subscribe(
			(data) => {
				this.availableCities = [];
				this.availableCities.push(data.city);
			},
			(error) => {
				console.error(error);
			},
		);
	}

	ngAfterViewInit() {
		this.route.fragment.subscribe(() => {
			const orderForm = document.getElementById('orderForm');

			setTimeout(() => {
				if (orderForm) {
					orderForm.scrollIntoView();
				}
			}, 1);
		});
	}

	get f() {
		return this.orderForm.controls;
	}

	onSubmit() {
		this.errors.clear();
		this.paymentError = null;
		this.acceptedOrderId = null;
		this.loading = true;

		const orders: Order[] = [];

		this.basketService.basket.forEach((el) => orders.push(el));

		const onlineOrder: OnlineOrder = {
			name: this.orderForm.get('firstName')?.value,
			surname: this.orderForm.get('surname')?.value,
			email: this.orderForm.get('email')?.value,
			phoneNr: this.orderForm.get('phoneNumber')?.value,
			floor: this.orderForm.get('floor')?.value,
			paymentMethod: this.orderForm.get('paymentMethod')?.value,
			restaurantId: sessionStorage.getItem('restaurantId'),
			address: {
				city: this.orderForm.get('city')?.value,
				street: this.orderForm.get('street')?.value,
				houseNr: this.orderForm.get('houseNr')?.value,
				flatNr: this.orderForm.get('flatNr')?.value,
				postcode: this.orderForm.get('postcode')?.value,
			},
			orders: orders,
		};

		this.loading = true;
		this.orderService.reserveOrder(onlineOrder).subscribe(
			(data) => {
				this.loading = false;
				this.isSuccessful = true;

				if (onlineOrder.paymentMethod === PaymentMethod.PAYPAL) {
					this.paymentService.payPayPal(data).subscribe(
						(link) => {
							this.pageNavigation.assign(link);
						},
						(error) => {
							this.paymentError = this.paymentErrorMessage(error);
							console.error(error);
						},
					);
				} else if (onlineOrder.paymentMethod === PaymentMethod.PAYU) {
					this.paymentService.payPayU(data).subscribe(
						(link) => {
							this.pageNavigation.assign(link);
						},
						(error) => {
							this.paymentError = this.paymentErrorMessage(error);
							console.error(error);
						},
					);
				} else {
					this.acceptedOrderId = data;
					this.basketService.addOrders(new Map());
					this.formDirective.resetForm({
						firstName: '',
						surname: '',
						email: '',
						phoneNumber: '',
						city: '',
						street: '',
						houseNr: '',
						flatNr: '',
						postcode: '',
						floor: '',
						paymentMethod: this.payment.PAYPAL,
					});
				}
			},
			(error) => {
				this.errors = new Map(
					Object.entries(error.error as Record<string, string>).map(([field, message]) => [
						FORM_FIELDS_BY_BACKEND_FIELD[field] ?? field,
						message,
					]),
				);
				this.orderForm.markAsPristine();
				this.loading = false;
				this.isSuccessful = false;
				console.error(error);
			},
		);
	}

	private paymentErrorMessage(error: HttpErrorResponse): string {
		try {
			const body = typeof error.error === 'string' ? JSON.parse(error.error) : error.error;
			const message = body ? Object.values(body)[0] : undefined;

			return typeof message === 'string' ? message : PAYMENT_ERROR;
		} catch {
			return PAYMENT_ERROR;
		}
	}
}
