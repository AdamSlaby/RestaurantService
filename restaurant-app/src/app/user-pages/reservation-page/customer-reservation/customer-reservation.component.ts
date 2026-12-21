import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, inject, viewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserGroup, faCalendar, faClock } from '@fortawesome/free-solid-svg-icons';

import { RegexPattern } from '../../../model/regex-pattern';
import { CustomerReservationStore } from './customer-reservation.store';

@Component({
	selector: 'app-customer-reservation',
	templateUrl: './customer-reservation.component.html',
	styleUrls: ['./customer-reservation.component.scss'],
	providers: [CustomerReservationStore],
	imports: [FaIconComponent, ReactiveFormsModule, RouterLink, DatePipe],
})
export class CustomerReservationComponent implements AfterViewInit {
	protected readonly store = inject(CustomerReservationStore);
	private route = inject(ActivatedRoute);
	private fb = inject(FormBuilder);

	protected faUserGroup = faUserGroup;
	protected faCalendar = faCalendar;
	protected faClock = faClock;
	private readonly formDirective = viewChild.required(FormGroupDirective);
	protected customerForm = this.fb.nonNullable.group({
		firstName: ['', [Validators.required, Validators.pattern(RegexPattern.NAME)]],
		surname: ['', [Validators.required, Validators.pattern(RegexPattern.SURNAME)]],
		email: ['', [Validators.required, Validators.email]],
		phoneNumber: ['', [Validators.required, Validators.pattern(RegexPattern.PHONE)]],
	});

	public ngAfterViewInit(): void {
		this.route.fragment.subscribe((fragment) => {
			const element = document.querySelector('#' + fragment);

			if (element) {
				element.scrollIntoView();
			}
		});
	}

	protected get f() {
		return this.customerForm.controls;
	}

	protected async onSubmit(): Promise<void> {
		if (await this.store.send(this.customerForm.getRawValue())) {
			this.formDirective().resetForm({ firstName: '', surname: '', email: '', phoneNumber: '' });
		} else {
			this.customerForm.markAsPristine();
		}
	}
}
