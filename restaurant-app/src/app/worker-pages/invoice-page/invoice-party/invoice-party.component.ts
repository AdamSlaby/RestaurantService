import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';

import { FieldErrorsComponent } from '../../../shared/field-errors/field-errors.component';
import { InvoiceParty } from '../invoice-form/invoice-form.store';

/** The seller's or the buyer's fields of the invoice form, bound to the parent's form; `prefix` names the inputs. */
@Component({
	selector: 'app-invoice-party',
	templateUrl: './invoice-party.component.html',
	styleUrls: ['./invoice-party.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FieldErrorsComponent, FormField],
})
export class InvoicePartyComponent {
	public readonly heading = input.required<string>();
	public readonly party = input.required<string>();
	public readonly prefix = input.required<'seller' | 'buyer'>();
	public readonly fields = input.required<FieldTree<InvoiceParty>>();
}
