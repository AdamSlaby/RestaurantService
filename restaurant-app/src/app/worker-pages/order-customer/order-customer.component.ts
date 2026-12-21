import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { ControlContainer, FormGroupDirective, ReactiveFormsModule } from '@angular/forms';

/** The customer's and the delivery address's fields of an online order, bound to the parent's form group. */
@Component({
	selector: 'app-order-customer',
	templateUrl: './order-customer.component.html',
	styleUrls: ['./order-customer.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [ReactiveFormsModule],
	viewProviders: [{ provide: ControlContainer, useExisting: FormGroupDirective }],
})
export class OrderCustomerComponent {
	protected readonly form = inject(FormGroupDirective);

	public readonly cities = input.required<string[]>();
	public readonly errors = input.required<Map<string, string>>();

	protected get fo() {
		return this.form.form.controls;
	}
}
