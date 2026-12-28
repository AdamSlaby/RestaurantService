import { AfterViewInit, Component, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserGroup, faCalendar, faClock } from '@fortawesome/free-solid-svg-icons';
import { TranslatePipe } from '@ngx-translate/core';

import { BusyDirective } from '../../../directive/busy.directive';
import { requiredMatching } from '../../../forms/rules';
import { serverErrors } from '../../../forms/server-errors';
import { hasVisibleErrors } from '../../../forms/visible-errors';
import { RegexPattern } from '../../../model/regex-pattern';
import { LocalDatePipe } from '../../../pipe/local-date.pipe';
import { FieldErrorsComponent } from '../../../shared/field-errors/field-errors.component';
import { CustomerDraft, CustomerReservationStore } from './customer-reservation.store';

const EMPTY_CUSTOMER: CustomerDraft = { name: '', surname: '', email: '', phoneNr: '' };

@Component({
	selector: 'app-customer-reservation',
	templateUrl: './customer-reservation.component.html',
	providers: [CustomerReservationStore],
	imports: [
		BusyDirective,
		LocalDatePipe,
		TranslatePipe,
		FieldErrorsComponent,
		FaIconComponent,
		FormRoot,
		FormField,
		RouterLink,
	],
})
export class CustomerReservationComponent implements AfterViewInit {
	protected readonly store = inject(CustomerReservationStore);
	protected readonly hasVisibleErrors = hasVisibleErrors;
	private route = inject(ActivatedRoute);

	protected faUserGroup = faUserGroup;
	protected faCalendar = faCalendar;
	protected faClock = faClock;

	private readonly customer = signal<CustomerDraft>({ ...EMPTY_CUSTOMER });
	protected readonly customerForm = form(
		this.customer,
		(path) => {
			requiredMatching(path.name, RegexPattern.NAME, {
				required: 'reservation.customer.name.required',
				invalid: 'reservation.customer.name.invalid',
				tooLong: { max: 32, message: 'reservation.customer.name.tooLong' },
			});
			requiredMatching(path.surname, RegexPattern.NAME, {
				required: 'reservation.customer.surname.required',
				invalid: 'reservation.customer.surname.invalid',
				tooLong: { max: 32, message: 'reservation.customer.surname.tooLong' },
			});
			required(path.email, { message: 'reservation.customer.emailField.required' });
			email(path.email, { message: 'reservation.customer.emailField.invalid' });
			requiredMatching(path.phoneNr, RegexPattern.PHONE, {
				required: 'reservation.customer.phoneNumber.required',
				invalid: 'reservation.customer.phoneNumber.invalid',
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
