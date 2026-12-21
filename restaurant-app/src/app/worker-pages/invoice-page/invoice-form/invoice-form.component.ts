import { Component, effect, inject, input, output, untracked, viewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faFileInvoice, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap';

import { NgbDateToDateAdapter } from '../../../adapter/datepicker-date-adapter';
import { GoodView } from '../../../model/invoice/good-view';
import { RegexPattern } from '../../../model/regex-pattern';
import { InvoiceGoodsComponent } from '../invoice-goods/invoice-goods.component';
import { InvoicePartyComponent } from '../invoice-party/invoice-party.component';
import { InvoiceFormStore } from './invoice-form.store';

@Component({
	selector: 'app-invoice-form',
	templateUrl: './invoice-form.component.html',
	styleUrls: ['./invoice-form.component.scss'],
	providers: [InvoiceFormStore, { provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	imports: [FaIconComponent, ReactiveFormsModule, NgbInputDatepicker, InvoicePartyComponent, InvoiceGoodsComponent],
})
export class InvoiceFormComponent {
	protected readonly store = inject(InvoiceFormStore);
	private fb = inject(FormBuilder);

	protected readonly form = viewChild<FormGroupDirective>('form');
	public readonly invoiceNr = input.required<string>();
	public readonly closeInvoiceDetails = output<void>();
	public readonly saved = output<void>();

	protected faXmark = faXmark;
	protected faFileInvoice = faFileInvoice;
	/** The backend's messages that belong to no field, shown under the form. */
	protected generalErrorKeys = ['invoiceNr', 'restaurantId', 'ingredientId'];
	protected invoiceForm = this.fb.group({
		nr: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(20)]),
		date: this.fb.control<Date | null>(null, [Validators.required]),
		sellerName: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(65)]),
		buyerName: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(65)]),
		sellerCity: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.CITY)]),
		sellerStreet: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.STREET)]),
		sellerHouseNr: this.fb.nonNullable.control('', [
			Validators.required,
			Validators.pattern(RegexPattern.HOUSE_NR),
		]),
		sellerFlatNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]),
		sellerPostcode: this.fb.nonNullable.control('', [
			Validators.required,
			Validators.pattern(RegexPattern.POSTCODE),
		]),
		buyerCity: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.CITY)]),
		buyerStreet: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.STREET)]),
		buyerHouseNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]),
		buyerFlatNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]),
		buyerPostcode: this.fb.nonNullable.control('', [
			Validators.required,
			Validators.pattern(RegexPattern.POSTCODE),
		]),
		sellerNip: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.NIP)]),
		buyerNip: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.NIP)]),
		completionDate: this.fb.control<Date | null>(null, [Validators.required]),
		price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
		goods: this.fb.control<GoodView[] | null>(null, [Validators.required]),
	});

	constructor() {
		this.store.show(this.invoiceNr);
		this.emptyFormForShownInvoice();
		this.fillFormWithLoadedInvoice();
	}

	protected get f() {
		return this.invoiceForm.controls;
	}

	protected closeComponent(): void {
		this.closeInvoiceDetails.emit();
	}

	protected async onInvoiceFormSubmit(): Promise<void> {
		const { goods, ...draft } = this.invoiceForm.getRawValue();
		const isNew = this.store.isNew();

		if (await this.store.save(draft, goods ?? [])) {
			if (isNew) {
				this.form()?.resetForm();
				this.invoiceForm.reset({ goods: [] });
			}

			this.saved.emit();
		} else {
			this.invoiceForm.markAsPristine();
		}
	}

	private emptyFormForShownInvoice(): void {
		effect(() => {
			const isNew = this.store.isNew();

			this.store.shownNr();
			untracked(() => {
				const directive = this.form();

				if (directive?.form) {
					directive.resetForm();
				}

				if (isNew) {
					this.invoiceForm.reset({ goods: [] });
				}
			});
		});
	}

	private fillFormWithLoadedInvoice(): void {
		effect(() => {
			const invoice = this.store.invoice();
			const goods = this.store.goods();

			if (invoice && goods) {
				untracked(() =>
					this.invoiceForm.patchValue({
						nr: invoice.nr,
						date: invoice.date,
						sellerName: invoice.sellerName,
						buyerName: invoice.buyerName,
						sellerCity: invoice.sellerAddress.city,
						sellerStreet: invoice.sellerAddress.street,
						sellerHouseNr: invoice.sellerAddress.houseNr,
						sellerFlatNr: invoice.sellerAddress.flatNr,
						sellerPostcode: invoice.sellerAddress.postcode,
						buyerCity: invoice.buyerAddress.city,
						buyerStreet: invoice.buyerAddress.street,
						buyerHouseNr: invoice.buyerAddress.houseNr,
						buyerFlatNr: invoice.buyerAddress.flatNr,
						buyerPostcode: invoice.buyerAddress.postcode,
						sellerNip: invoice.sellerNip,
						buyerNip: invoice.buyerNip,
						completionDate: invoice.completionDate,
						price: invoice.price,
						goods,
					}),
				);
			}
		});
	}
}
