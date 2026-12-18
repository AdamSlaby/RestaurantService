import { CurrencyPipe } from '@angular/common';
import { Component, Input, OnInit, ChangeDetectionStrategy, inject, output, ViewChild } from '@angular/core';
import {
	AbstractControl,
	UntypedFormBuilder,
	NgForm,
	Validators,
	ReactiveFormsModule,
	FormsModule,
} from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCartShopping, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { MealService } from 'src/app/service/meal.service';
import { OrderService } from 'src/app/service/order.service';
import { RestaurantService } from 'src/app/service/restaurant.service';

import { DishListView } from '../../model/dish/dish-list-view';
import { OnlineOrder } from '../../model/order/online-order';
import { OnlineOrderInfo } from '../../model/order/online-order-info';
import { Order } from '../../model/order/order';
import { OrderInfo } from '../../model/order/order-info';
import { OrderShortInfo } from '../../model/order/order-short-info';
import { RestaurantOrder } from '../../model/order/restaurant-order';
import { RestaurantOrderInfo } from '../../model/order/restaurant-order-info';
import { PaymentMethod } from '../../model/payment-method';
import { RegexPattern } from '../../model/regex-pattern';
import { ZonedTimePipe } from '../../pipe/zoned-time.pipe';
import { SessionService } from '../../service/session.service';
import { ErrorUtility } from '../../utility/error-utility';
import { MapperUtility } from '../../utility/mapper-utility';

@Component({
	selector: 'app-order-info',
	templateUrl: './order-info.component.html',
	styleUrls: ['./order-info.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, ReactiveFormsModule, NgbTooltip, FormsModule, CurrencyPipe, ZonedTimePipe],
})
export class OrderInfoComponent implements OnInit {
	private session = inject(SessionService);
	private fb = inject(UntypedFormBuilder);
	private mealService = inject(MealService);
	private orderService = inject(OrderService);
	private restaurantService = inject(RestaurantService);

	@ViewChild('form') onlineForm!: NgForm;
	@ViewChild('form2') restaurantForm!: NgForm;
	readonly closeOrderDetails = output<void>();
	readonly saved = output<void>();
	@Input() set orderInfo(value: OrderShortInfo | 'Online' | 'Restaurant') {
		this._orderInfo = null;
		this.disabled = false;
		this.newOrder = false;
		this.onlineOrderForm.enable();
		this.restaurantOrderForm.enable();

		if (typeof value === 'string') {
			this.newOrder = true;
			this.showOnlineForm = value === 'Online';

			if (this.showOnlineForm) {
				this.onlineForm?.resetForm();
				this.onlineOrderForm.reset({ paymentMethod: PaymentMethod.CASH, orders: [] });
			} else {
				this.restaurantForm?.resetForm();
				this.restaurantOrderForm.reset({ orders: [], tableId: '' });
			}
		} else {
			this.showOnlineForm = value.type === 'Online';

			if (value.type === 'Online') {
				this.disabled = true;
			}

			if (value.completed) {
				this.disabled = true;

				if (value.type === 'Online') {
					this.onlineOrderForm.disable();
				}

				if (value.type === 'Restaurant') {
					this.restaurantOrderForm.disable();
				}
			}

			this.getOrderInfo(value);
		}
	}
	disabled = false;
	_orderInfo: OnlineOrderInfo | RestaurantOrderInfo | null = null;
	showOnlineForm = false;
	newOrder = false;
	loading = false;
	isSuccessful = false;
	faXmark = faXmark;
	faCartShopping = faCartShopping;
	selectedDishId!: string;
	selectedDishAmount: number | null = null;
	availableCities: string[] = [];
	errors: Map<string, string> = new Map<string, string>();
	tables!: number[];
	dishes!: DishListView[];
	onlineOrderForm = this.fb.group({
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
		paymentMethod: [PaymentMethod.CASH, [Validators.required]],
		orders: [[], [Validators.required]],
	});
	restaurantOrderForm = this.fb.group({
		orders: [[], [Validators.required]],
		tableId: ['', [Validators.required, Validators.min(1)]],
	});

	ngOnInit(): void {
		this.mealService.getAllMeals().subscribe(
			(data) => {
				this.dishes = data;
			},
			(error) => {
				console.error(error);
			},
		);

		const restaurantId = this.session.chosenRestaurant();

		this.restaurantService.getRestaurantShortInfo(restaurantId).subscribe(
			(data) => {
				this.availableCities = [];
				this.availableCities.push(data.city);
			},
			(error) => {
				console.error(error);
			},
		);
		this.restaurantService.getAllTables(restaurantId).subscribe(
			(data) => {
				this.tables = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	/** Whether the order shown has been paid; only online orders record it. */
	get paid(): boolean {
		return this._orderInfo !== null && 'paid' in this._orderInfo && this._orderInfo.paid;
	}

	get fo() {
		return this.onlineOrderForm.controls;
	}

	get fr() {
		return this.restaurantOrderForm.controls;
	}

	closeComponent() {
		this.closeOrderDetails.emit();
	}

	getInvalidControl() {
		const controls = this.fo;

		for (const name in controls) {
			if (controls[name].invalid) {
				console.log(controls[name]);
			}
		}

		return true;
	}

	onOnlineOrderFormSubmit() {
		this.errors.clear();

		const orderArr: Order[] = [];

		this.onlineOrderForm
			.get('orders')
			?.value.forEach((el: OrderInfo) => orderArr.push(MapperUtility.mapOrderInfoToOrder(el)));

		const order: OnlineOrder = {
			name: this.onlineOrderForm.get('firstName')?.value,
			surname: this.onlineOrderForm.get('surname')?.value,
			phoneNr: this.onlineOrderForm.get('phoneNumber')?.value,
			email: this.onlineOrderForm.get('email')?.value,
			floor: this.onlineOrderForm.get('floor')?.value,
			restaurantId: this.session.chosenRestaurant(),
			orders: orderArr,
			address: {
				city: this.onlineOrderForm.get('city')?.value,
				street: this.onlineOrderForm.get('street')?.value,
				houseNr: this.onlineOrderForm.get('houseNr')?.value,
				flatNr: this.onlineOrderForm.get('flatNr')?.value,
				postcode: this.onlineOrderForm.get('postcode')?.value,
			},
			paymentMethod: this.onlineOrderForm.get('paymentMethod')?.value,
		};

		this.loading = true;

		if (this.newOrder) {
			this.orderService.reserveOrder(order).subscribe(
				() => {
					this.loading = false;
					this.onlineForm.resetForm();
					this.onlineOrderForm.reset({ paymentMethod: PaymentMethod.CASH, orders: [] });
					this.isSuccessful = true;
					this.saved.emit();
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
					this.onlineOrderForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
					console.error(error);
				},
			);
		}
	}

	private getOrderInfo(value: OrderShortInfo): void {
		if (value.type === 'Online') {
			this.orderService.getOrderInfo(value.id, value.type).subscribe(
				(data) => {
					this._orderInfo = data.onlineOrder;
					this.onlineOrderForm.patchValue({
						firstName: this._orderInfo.name,
						surname: this._orderInfo.surname,
						email: this._orderInfo.email,
						phoneNumber: this._orderInfo.phoneNr,
						city: this._orderInfo.address.city,
						street: this._orderInfo.address.street,
						houseNr: this._orderInfo.address.houseNr,
						flatNr: this._orderInfo.address.flatNr,
						postcode: this._orderInfo.address.postcode,
						floor: this._orderInfo.floor,
						paymentMethod: this._orderInfo.paymentMethod,
						orders: this._orderInfo.orders,
					});
				},
				(error) => {
					console.error(error);
				},
			);
		} else {
			this.orderService.getOrderInfo(value.id, value.type).subscribe(
				(data) => {
					this._orderInfo = data.restaurantOrder;
					this.restaurantOrderForm.patchValue({
						orders: this._orderInfo.orders,
						tableId: this._orderInfo.tableId,
					});
				},
				(error) => {
					console.error(error);
				},
			);
		}
	}

	removeDish(index: number, controls: Record<string, AbstractControl>) {
		controls['orders'].value.splice(index, 1);
		controls['orders'].setValue(controls['orders'].value);
	}

	addDish(controls: Record<string, AbstractControl>) {
		this.errors.clear();

		const typed = (this.selectedDishId ?? '').toString().trim();
		const dish = this.dishes.find((el) => el.id.toString() === typed || el.name === typed);

		if (!dish) {
			this.errors.set('order', 'Nie znaleziono dania o podanej nazwie lub identyfikatorze.');
		} else {
			const restaurantId = this.session.chosenRestaurant();

			this.loading = true;

			const order = this.mapDishToOrder(dish);

			this.mealService.validateOrder(restaurantId, order).subscribe(
				() => {
					this.loading = false;
					controls['orders'].value.push({
						dishId: order.dishId,
						name: order.name,
						amount: order.amount,
						price: order.price,
						isNew: true,
					} as OrderInfo);
					controls['orders'].setValue(controls['orders'].value);

					this.selectedDishId = '';
					this.selectedDishAmount = null;
				},
				(error) => {
					this.errors = ErrorUtility.isRejection(error)
						? new Map([['order', ErrorUtility.reason(error, 'Nie udało się dodać dania.')]])
						: new Map<string, string>();
					this.loading = false;
					console.error(error);
				},
			);
		}
	}

	mapDishToOrder(dish: DishListView): Order {
		return {
			dishId: dish.id,
			amount: this.selectedDishAmount,
			name: dish.name,
			price: dish.price * (this.selectedDishAmount ?? 0),
		} as Order;
	}

	onRestaurantOrderFormSubmit() {
		this.errors.clear();

		let price = 0;
		const orderArr: Order[] = [];

		this.restaurantOrderForm.get('orders')?.value.forEach((el: OrderInfo) => {
			if (el.isNew && el.isNew === true) {
				orderArr.push(MapperUtility.mapOrderInfoToOrder(el));
			}
		});
		orderArr.forEach((el) => (price += el.price));

		const order: RestaurantOrder = {
			tableId: this.restaurantOrderForm.get('tableId')?.value,
			restaurantId: this.session.chosenRestaurant(),
			orders: orderArr,
			price: price,
		};

		this.loading = true;

		if (this.newOrder) {
			this.orderService.addRestaurantOrder(order).subscribe(
				() => {
					this.loading = false;
					this.restaurantForm.resetForm();
					this.restaurantOrderForm.reset({ orders: [], tableId: '' });
					this.isSuccessful = true;
					this.saved.emit();
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
					this.restaurantOrderForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
					console.error(error);
				},
			);
		} else if (this._orderInfo !== null) {
			this.orderService.updateRestaurantOrder(this._orderInfo.id, order).subscribe(
				() => {
					this.loading = false;
					this.restaurantOrderForm.get('orders')?.value.forEach((el: OrderInfo) => (el.isNew = false));
					this.isSuccessful = true;
					this.saved.emit();
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
					this.restaurantOrderForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
					console.error(error);
				},
			);
		}
	}
}
