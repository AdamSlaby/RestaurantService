import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';

import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { OnlineOrderDraft } from '../order-info/order-info.store';

/** The customer's and the delivery address's fields of an online order, bound to the parent's form. */
@Component({
	selector: 'app-order-customer',
	templateUrl: './order-customer.component.html',
	styleUrls: ['./order-customer.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FieldErrorsComponent, FormField],
})
export class OrderCustomerComponent {
	public readonly order = input.required<FieldTree<OnlineOrderDraft>>();
	public readonly cities = input.required<string[]>();
}
