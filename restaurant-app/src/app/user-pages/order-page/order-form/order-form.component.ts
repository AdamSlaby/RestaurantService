import { AfterViewInit, Component, inject, viewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPaypal } from '@fortawesome/free-brands-svg-icons';
import { faCreditCard, faMoneyBill1Wave } from '@fortawesome/free-solid-svg-icons';

import { PaymentMethod } from '../../../model/payment-method';
import { RegexPattern } from '../../../model/regex-pattern';
import { OrderFormStore } from './order-form.store';

@Component({
	selector: 'app-order-form',
	templateUrl: './order-form.component.html',
	styleUrls: ['./order-form.component.scss'],
	providers: [OrderFormStore],
	imports: [ReactiveFormsModule, FaIconComponent, RouterLink],
})
export class OrderFormComponent implements AfterViewInit {
	protected readonly store = inject(OrderFormStore);
	private fb = inject(FormBuilder);
	private route = inject(ActivatedRoute);

	private readonly formDirective = viewChild.required(FormGroupDirective);
	protected faMoneyBill1Wave = faMoneyBill1Wave;
	protected payment = PaymentMethod;
	protected faCreditCard = faCreditCard;
	protected faPaypal = faPaypal;
	protected orderForm = this.fb.nonNullable.group({
		firstName: ['', [Validators.required, Validators.pattern(RegexPattern.NAME)]],
		surname: ['', [Validators.required, Validators.pattern(RegexPattern.SURNAME)]],
		email: ['', [Validators.required, Validators.email]],
		phoneNumber: ['', [Validators.required, Validators.pattern(RegexPattern.PHONE)]],
		city: ['', [Validators.required]],
		street: ['', [Validators.required, Validators.pattern(RegexPattern.STREET)]],
		houseNr: ['', [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]],
		flatNr: ['', [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]],
		postcode: ['', [Validators.required, Validators.pattern(RegexPattern.POSTCODE)]],
		floor: this.fb.nonNullable.control<number | '' | null>(''),
		paymentMethod: [PaymentMethod.PAYPAL, [Validators.required]],
	});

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

	protected get f() {
		return this.orderForm.controls;
	}

	protected async onSubmit(): Promise<void> {
		if (await this.store.place(this.orderForm.getRawValue())) {
			this.formDirective().resetForm({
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
				paymentMethod: PaymentMethod.PAYPAL,
			});
		} else {
			this.orderForm.markAsPristine();
		}
	}
}
