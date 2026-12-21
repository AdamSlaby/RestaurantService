import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { ControlContainer, FormGroupDirective, ReactiveFormsModule } from '@angular/forms';

/** The seller's or the buyer's fields of the invoice form, bound to the parent's form group under `prefix`. */
@Component({
	selector: 'app-invoice-party',
	templateUrl: './invoice-party.component.html',
	styleUrls: ['./invoice-party.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [ReactiveFormsModule],
	viewProviders: [{ provide: ControlContainer, useExisting: FormGroupDirective }],
})
export class InvoicePartyComponent {
	protected readonly form = inject(FormGroupDirective);

	public readonly heading = input.required<string>();
	public readonly party = input.required<string>();
	public readonly prefix = input.required<'seller' | 'buyer'>();
	public readonly errors = input.required<Map<string, string>>();

	protected get f() {
		return this.form.form.controls;
	}
}
