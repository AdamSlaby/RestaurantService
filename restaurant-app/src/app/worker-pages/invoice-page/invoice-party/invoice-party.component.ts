import { Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';

import { TranslatePipe } from '@ngx-translate/core';

import { FieldErrorsComponent } from '../../../shared/field-errors/field-errors.component';
import { InvoiceParty } from '../invoice-form/invoice-form.store';

/** The seller's or the buyer's fields of the invoice form, bound to the parent's form; `prefix` names the inputs and picks the texts. */
@Component({
	selector: 'app-invoice-party',
	templateUrl: './invoice-party.component.html',
	styleUrls: ['./invoice-party.component.scss'],
	imports: [TranslatePipe, FieldErrorsComponent, FormField],
})
export class InvoicePartyComponent {
	public readonly prefix = input.required<'seller' | 'buyer'>();
	public readonly fields = input.required<FieldTree<InvoiceParty>>();
}
