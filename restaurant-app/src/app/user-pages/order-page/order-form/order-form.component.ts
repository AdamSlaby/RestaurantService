import { AfterViewInit, Component, inject, signal } from '@angular/core';
import { apply, email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPaypal } from '@fortawesome/free-brands-svg-icons';
import { faCreditCard, faMoneyBill1Wave } from '@fortawesome/free-solid-svg-icons';

import { addressSchema } from '../../../forms/address-schema';
import { requiredMatching } from '../../../forms/rules';
import { serverErrors } from '../../../forms/server-errors';
import { PaymentMethod } from '../../../model/payment-method';
import { RegexPattern } from '../../../model/regex-pattern';
import { FieldErrorsComponent } from '../../../shared/field-errors/field-errors.component';
import { OrderDraft, OrderFormStore } from './order-form.store';

/** A new order: nothing filled in, PayPal chosen. */
const EMPTY_ORDER: OrderDraft = {
	name: '',
	surname: '',
	email: '',
	phoneNr: '',
	address: { city: '', street: '', houseNr: '', flatNr: '', postcode: '' },
	floor: null,
	paymentMethod: PaymentMethod.PAYPAL,
};

@Component({
	selector: 'app-order-form',
	templateUrl: './order-form.component.html',
	providers: [OrderFormStore],
	imports: [FieldErrorsComponent, FormRoot, FormField, FaIconComponent, RouterLink],
})
export class OrderFormComponent implements AfterViewInit {
	protected readonly store = inject(OrderFormStore);
	private route = inject(ActivatedRoute);

	protected faMoneyBill1Wave = faMoneyBill1Wave;
	protected payment = PaymentMethod;
	protected faCreditCard = faCreditCard;
	protected faPaypal = faPaypal;
	private readonly order = signal<OrderDraft>(EMPTY_ORDER);
	protected readonly orderForm = form(
		this.order,
		(path) => {
			requiredMatching(path.name, RegexPattern.NAME, {
				required: 'Imię jest wymagane',
				invalid: 'Imię jest nieprawidłowe',
				tooLong: { max: 32, message: 'Imię jest za długie. Może mieć maksymalnie 32 znaki' },
			});
			requiredMatching(path.surname, RegexPattern.SURNAME, {
				required: 'Nazwisko jest wymagane',
				invalid: 'Nazwisko jest nieprawidłowe',
				tooLong: { max: 32, message: 'Nazwisko jest za długie. Może mieć maksymalnie 32 znaki' },
			});
			required(path.email, { message: 'Email jest wymagany' });
			email(path.email, { message: 'Email jest nieprawidłowy' });
			requiredMatching(path.phoneNr, RegexPattern.PHONE, {
				required: 'Numer telefonu jest wymagany',
				invalid: 'Numer telefonu jest nieprawidłowy',
			});
			apply(path.address, addressSchema);
		},
		{
			submission: {
				action: async (field) => {
					if (await this.store.place(field().value())) {
						field().reset(EMPTY_ORDER);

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
						},
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	public ngAfterViewInit(): void {
		this.route.fragment.subscribe(() => {
			const orderForm = document.getElementById('orderForm');

			setTimeout(() => {
				if (orderForm) {
					orderForm.scrollIntoView();
				}
			}, 1);
		});
	}
}
