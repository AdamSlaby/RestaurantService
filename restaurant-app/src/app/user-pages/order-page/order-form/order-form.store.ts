import { inject } from '@angular/core';

import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, Observable, pipe, switchMap, tap } from 'rxjs';

import { Address } from '../../../model/address';
import { OnlineOrder } from '../../../model/order/online-order';
import { Order } from '../../../model/order/order';
import { ReservedOrder } from '../../../model/order/reserved-order';
import { PaymentMethod } from '../../../model/payment-method';
import { OrderService } from '../../../service/order.service';
import { PageNavigation } from '../../../service/page-navigation';
import { PaymentService } from '../../../service/payment.service';
import { RestaurantService } from '../../../service/restaurant.service';
import { BasketStore } from '../../../store/basket.store';
import { VisitorStore } from '../../../store/visitor.store';
import { ErrorUtility } from '../../../utility/error-utility';
import { dishRefusals, RefusedDish } from '../../../utility/refused-dishes';
import { isPaymentProviderPage } from './payment-page';

const PAYMENT_ERROR = 'order.form.paymentFailed';

/** What the customer filled in on the order form, in the shape of the order the backend reserves. */
export interface OrderDraft {
	name: string;
	surname: string;
	email: string;
	phoneNr: string;
	address: Address;
	floor: number | null;
	paymentMethod: PaymentMethod;
}

interface OrderFormState {
	/** The cities the restaurant delivers to: its own. */
	cities: string[];
	/** The backend's messages by form field, from the last order it refused. */
	errors: Map<string, string>;
	/** The dishes the backend refused in the last order, with the reasons. */
	refusedDishes: RefusedDish[];
	/** Why the payment page could not be opened; null when the interceptor's toast says it. */
	paymentError: string | null;
	/** The number of the last order accepted to be paid on delivery. */
	acceptedOrderId: number | null;
}

/** The state before an order is answered. */
const NOTHING_PLACED: Omit<OrderFormState, 'cities'> = {
	errors: new Map(),
	refusedDishes: [],
	paymentError: null,
	acceptedOrderId: null,
};

/** The payment provider's reason when the backend refuses the payment page, or a general one. */
function paymentErrorMessage(error: unknown): string | null {
	if (!ErrorUtility.isRejection(error)) {
		return null;
	}

	try {
		const body: unknown = typeof error.error === 'string' ? JSON.parse(error.error) : error.error;
		const message: unknown = body && typeof body === 'object' ? Object.values(body)[0] : undefined;

		return typeof message === 'string' ? message : PAYMENT_ERROR;
	} catch {
		return PAYMENT_ERROR;
	}
}

/** Opens the provider's payment page; the message to show instead when the link is not PayPal's or PayU's. */
function openPaymentPage(link: string, navigation: PageNavigation): string | null {
	if (!isPaymentProviderPage(link)) {
		return PAYMENT_ERROR;
	}

	navigation.assign(link);

	return null;
}

/** The provider's payment page for the reserved order. */
function paymentPage(service: PaymentService, order: ReservedOrder, method: PaymentMethod): Observable<string> {
	return method === PaymentMethod.PAYPAL ? service.payPayPal(order) : service.payPayU(order);
}

/** The order the backend reserves: the customer, the delivery address and the basket's dishes. */
function onlineOrder(draft: OrderDraft, orders: Order[], restaurantId: string | null): OnlineOrder {
	return { ...draft, restaurantId, orders };
}

/** The order form: the delivery city, and placing the basket's order with its payment. */
export const OrderFormStore = signalStore(
	withState<OrderFormState>(() => ({
		cities: [],
		...NOTHING_PLACED,
	})),
	withMethods((store) => {
		const restaurantService = inject(RestaurantService);
		const orderService = inject(OrderService);
		const paymentService = inject(PaymentService);
		const pageNavigation = inject(PageNavigation);
		const basket = inject(BasketStore);
		const visitor = inject(VisitorStore);
		const pay = (reserved: ReservedOrder, method: PaymentMethod): Promise<boolean> =>
			firstValueFrom(paymentPage(paymentService, reserved, method)).then(
				(link) => {
					patchState(store, { paymentError: openPaymentPage(link, pageNavigation) });

					return false;
				},
				(error: unknown) => {
					patchState(store, { paymentError: paymentErrorMessage(error) });

					return false;
				},
			);

		const accept = (orderId: number): boolean => {
			patchState(store, { acceptedOrderId: orderId });
			basket.empty();

			return true;
		};

		return {
			loadCities: rxMethod<void>(
				pipe(
					switchMap(() =>
						restaurantService.getRestaurantShortInfo(visitor.restaurantId()).pipe(
							tap((info) => patchState(store, { cities: [info.city] })),
							catchError(() => EMPTY),
						),
					),
				),
			),
			/**
			 * Reserves the order; PayPal and PayU then open the provider's page. True when the order is
			 * accepted to be paid on delivery (the basket is emptied); false otherwise, with the reasons in state.
			 */
			place(draft: OrderDraft): Promise<boolean> {
				const order = onlineOrder(draft, [...basket.basket().values()], visitor.restaurantId());

				patchState(store, NOTHING_PLACED);

				return firstValueFrom(orderService.reserveOrder(order)).then(
					(reserved) =>
						order.paymentMethod === PaymentMethod.PAYPAL || order.paymentMethod === PaymentMethod.PAYU
							? pay(reserved, order.paymentMethod)
							: accept(reserved.orderId),
					(error: unknown) => {
						patchState(store, dishRefusals(ErrorUtility.fieldErrors(error), order.orders));

						return false;
					},
				);
			},
		};
	}),
	withHooks({
		onInit(store): void {
			store.loadCities();
		},
	}),
);
