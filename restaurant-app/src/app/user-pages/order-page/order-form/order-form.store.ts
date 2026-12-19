import { inject } from '@angular/core';

import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, Observable, pipe, switchMap, tap } from 'rxjs';

import { OnlineOrder } from '../../../model/order/online-order';
import { Order } from '../../../model/order/order';
import { PaymentMethod } from '../../../model/payment-method';
import { OrderService } from '../../../service/order.service';
import { PageNavigation } from '../../../service/page-navigation';
import { PaymentService } from '../../../service/payment.service';
import { RestaurantService } from '../../../service/restaurant.service';
import { BasketStore } from '../../../store/basket.store';
import { VisitorStore } from '../../../store/visitor.store';
import { ErrorUtility } from '../../../utility/error-utility';

const FORM_FIELDS_BY_BACKEND_FIELD: Record<string, string> = {
	phoneNr: 'phoneNumber',
	'address.city': 'city',
	'address.street': 'street',
	'address.houseNr': 'houseNr',
	'address.flatNr': 'flatNr',
	'address.postcode': 'postcode',
};

const PAYMENT_ERROR = 'Nie udało się przejść do płatności. Spróbuj ponownie.';

/** What the customer filled in on the order form. */
export interface OrderDraft {
	firstName: string;
	surname: string;
	email: string;
	phoneNumber: string;
	city: string;
	street: string;
	houseNr: string;
	flatNr: string;
	postcode: string;
	floor: number | '' | null;
	paymentMethod: PaymentMethod;
}

interface OrderFormState {
	/** The cities the restaurant delivers to: its own. */
	cities: string[];
	/** The backend's messages by form field, from the last order it refused. */
	errors: Map<string, string>;
	/** Why the payment page could not be opened; null when the interceptor's toast says it. */
	paymentError: string | null;
	/** The number of the last order accepted to be paid on delivery. */
	acceptedOrderId: number | null;
}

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

/** The provider's payment page for the reserved order. */
function paymentPage(service: PaymentService, orderId: number, method: PaymentMethod): Observable<string> {
	return method === PaymentMethod.PAYPAL ? service.payPayPal(orderId) : service.payPayU(orderId);
}

/** The order the backend reserves: the customer, the delivery address and the basket's dishes. */
function onlineOrder(draft: OrderDraft, orders: Order[], restaurantId: string | null): OnlineOrder {
	return {
		name: draft.firstName,
		surname: draft.surname,
		email: draft.email,
		phoneNr: draft.phoneNumber,
		floor: draft.floor,
		paymentMethod: draft.paymentMethod,
		restaurantId,
		address: {
			city: draft.city,
			street: draft.street,
			houseNr: draft.houseNr,
			flatNr: draft.flatNr,
			postcode: draft.postcode,
		},
		orders,
	};
}

/** The order form: the delivery city, and placing the basket's order with its payment. */
export const OrderFormStore = signalStore(
	withState<OrderFormState>(() => ({ cities: [], errors: new Map(), paymentError: null, acceptedOrderId: null })),
	withMethods((store) => {
		const restaurantService = inject(RestaurantService);
		const orderService = inject(OrderService);
		const paymentService = inject(PaymentService);
		const pageNavigation = inject(PageNavigation);
		const basket = inject(BasketStore);
		const visitor = inject(VisitorStore);
		const pay = (orderId: number, method: PaymentMethod): Promise<boolean> =>
			firstValueFrom(paymentPage(paymentService, orderId, method)).then(
				(link) => {
					pageNavigation.assign(link);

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

				patchState(store, { errors: new Map<string, string>(), paymentError: null, acceptedOrderId: null });

				return firstValueFrom(orderService.reserveOrder(order)).then(
					(orderId) =>
						order.paymentMethod === PaymentMethod.PAYPAL || order.paymentMethod === PaymentMethod.PAYU
							? pay(orderId, order.paymentMethod)
							: accept(orderId),
					(error: unknown) => {
						patchState(store, { errors: ErrorUtility.fieldErrors(error, FORM_FIELDS_BY_BACKEND_FIELD) });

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
