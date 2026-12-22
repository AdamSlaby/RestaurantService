import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserGroup, faCalendar, faClock } from '@fortawesome/free-solid-svg-icons';

import { requiredMatching } from '../../../forms/rules';
import { serverErrors } from '../../../forms/server-errors';
import { RegexPattern } from '../../../model/regex-pattern';
import { FieldErrorsComponent } from '../../../shared/field-errors/field-errors.component';
import { CustomerDraft, CustomerReservationStore } from './customer-reservation.store';

const EMPTY_CUSTOMER: CustomerDraft = { name: '', surname: '', email: '', phoneNr: '' };

@Component({
	selector: 'app-customer-reservation',
	templateUrl: './customer-reservation.component.html',
	providers: [CustomerReservationStore],
	imports: [FieldErrorsComponent, FaIconComponent, FormRoot, FormField, RouterLink, DatePipe],
})
export class CustomerReservationComponent implements AfterViewInit {
	protected readonly store = inject(CustomerReservationStore);
	private route = inject(ActivatedRoute);

	protected faUserGroup = faUserGroup;
	protected faCalendar = faCalendar;
	protected faClock = faClock;

	private readonly customer = signal<CustomerDraft>({ ...EMPTY_CUSTOMER });
	protected readonly customerForm = form(
		this.customer,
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
		},
		{
			submission: {
				action: async (field) => {
					if (await this.store.send(field().value())) {
						field().reset({ ...EMPTY_CUSTOMER });

						return undefined;
					}

					return serverErrors(
						this.store.errors(),
						{ name: field.name, surname: field.surname, email: field.email, phoneNr: field.phoneNr },
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	public ngAfterViewInit(): void {
		this.route.fragment.subscribe((fragment) => {
			const element = document.querySelector('#' + fragment);

			if (element) {
				element.scrollIntoView();
			}
		});
	}
}
