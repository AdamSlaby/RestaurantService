import { KeyValuePipe } from '@angular/common';
import { Component, Input, OnInit, ChangeDetectionStrategy, inject, output, ViewChild } from '@angular/core';
import { UntypedFormBuilder, NgForm, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faFileInvoice, faXmark, faPlus } from '@fortawesome/free-solid-svg-icons';
import { NgbDateAdapter, NgbInputDatepicker, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { Good } from 'src/app/model/invoice/good';
import { Invoice } from 'src/app/model/invoice/invoice';
import { IngredientService } from 'src/app/service/ingredient.service';
import { InvoiceService } from 'src/app/service/invoice.service';
import { UnitService } from 'src/app/service/unit.service';

import { NgbDateToDateAdapter } from '../../../adapter/datepicker-date-adapter';
import { GoodView } from '../../../model/invoice/good-view';
import { InvoiceView } from '../../../model/invoice/invoice-view';
import { Unit } from '../../../model/meal/unit';
import { RegexPattern } from '../../../model/regex-pattern';
import { SessionService } from '../../../service/session.service';
import { ErrorUtility } from '../../../utility/error-utility';

const TAX_RATES: Record<string, number> = { A: 0.23, B: 0.08, C: 0.05, D: 0, E: 0 };

@Component({
	selector: 'app-invoice-form',
	templateUrl: './invoice-form.component.html',
	styleUrls: ['./invoice-form.component.scss'],
	providers: [{ provide: NgbDateAdapter, useClass: NgbDateToDateAdapter }],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, ReactiveFormsModule, NgbInputDatepicker, NgbTooltip, FormsModule, KeyValuePipe],
})
export class InvoiceFormComponent implements OnInit {
	private session = inject(SessionService);
	private fb = inject(UntypedFormBuilder);
	private invoiceService = inject(InvoiceService);
	private ingredientService = inject(IngredientService);
	private unitService = inject(UnitService);

	@ViewChild('form') form!: NgForm;
	readonly closeInvoiceDetails = output<void>();
	readonly saved = output<void>();

	@Input() set invoiceNr(value: string) {
		this._invoiceNr = value;
		this.errors = new Map<string, string>();
		this.isSuccessful = false;
		this.form?.resetForm();

		if (value === '') {
			this.ingredientService.getAllIngredientsMap().subscribe(
				(data) => {
					this.ingredients = new Map<number, string>();
					Object.entries(data).forEach((value) => this.ingredients.set(Number.parseInt(value[0]), value[1]));
				},
				(error) => {
					console.error(error);
				},
			);
			this.invoiceForm.reset({ goods: [] });
		} else {
			this.invoiceService.getInvoice(value).subscribe(
				(data) => {
					if (this._invoiceNr !== value) {
						return;
					}

					this.invoiceInfo = data;
					this.invoiceInfo.date = new Date(this.invoiceInfo.date);
					this.invoiceInfo.completionDate = new Date(this.invoiceInfo.completionDate);
					this.ingredientService.getAllIngredientsMap().subscribe(
						(data) => {
							this.ingredients = new Map<number, string>();
							Object.entries(data).forEach((value) =>
								this.ingredients.set(Number.parseInt(value[0]), value[1]),
							);
							this.invoiceInfo.goods.forEach(
								(el) => (el.ingredient = this.ingredients.get(el.ingredientId)),
							);
						},
						(error) => {
							console.error(error);
						},
					);

					this.invoiceForm.patchValue({
						nr: this.invoiceInfo.nr,
						date: this.invoiceInfo.date,
						sellerName: this.invoiceInfo.sellerName,
						buyerName: this.invoiceInfo.buyerName,
						sellerCity: this.invoiceInfo.sellerAddress.city,
						sellerStreet: this.invoiceInfo.sellerAddress.street,
						sellerHouseNr: this.invoiceInfo.sellerAddress.houseNr,
						sellerFlatNr: this.invoiceInfo.sellerAddress.flatNr,
						sellerPostcode: this.invoiceInfo.sellerAddress.postcode,
						buyerCity: this.invoiceInfo.buyerAddress.city,
						buyerStreet: this.invoiceInfo.buyerAddress.street,
						buyerHouseNr: this.invoiceInfo.buyerAddress.houseNr,
						buyerFlatNr: this.invoiceInfo.buyerAddress.flatNr,
						buyerPostcode: this.invoiceInfo.buyerAddress.postcode,
						sellerNip: this.invoiceInfo.sellerNip,
						buyerNip: this.invoiceInfo.buyerNip,
						completionDate: this.invoiceInfo.completionDate,
						price: this.invoiceInfo.price,
						goods: this.invoiceInfo.goods,
					});
				},
				(error) => {
					console.error(error);
				},
			);
		}
	}

	faXmark = faXmark;
	faFileInvoice = faFileInvoice;
	faPlus = faPlus;
	_invoiceNr!: string;
	invoiceInfo!: InvoiceView;
	loading = false;
	isSuccessful = false;
	units!: Unit[];
	ingredients!: Map<number, string>;
	taxTypes = Object.keys(TAX_RATES);
	errors: Map<string, string> = new Map<string, string>();
	generalErrorKeys = ['invoiceNr', 'restaurantId', 'ingredientId'];
	invoiceForm = this.fb.group({
		nr: [null, [Validators.required, Validators.maxLength(20)]],
		date: [null, [Validators.required]],
		sellerName: [null, [Validators.required, Validators.maxLength(65)]],
		buyerName: [null, [Validators.required, Validators.maxLength(65)]],
		sellerCity: [null, [Validators.required, Validators.pattern(RegexPattern.CITY)]],
		sellerStreet: [null, [Validators.required, Validators.pattern(RegexPattern.STREET)]],
		sellerHouseNr: [null, [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]],
		sellerFlatNr: [null, [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]],
		sellerPostcode: [null, [Validators.required, Validators.pattern(RegexPattern.POSTCODE)]],
		buyerCity: [null, [Validators.required, Validators.pattern(RegexPattern.CITY)]],
		buyerStreet: [null, [Validators.required, Validators.pattern(RegexPattern.STREET)]],
		buyerHouseNr: [null, [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]],
		buyerFlatNr: [null, [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]],
		buyerPostcode: [null, [Validators.required, Validators.pattern(RegexPattern.POSTCODE)]],
		sellerNip: [null, [Validators.required, Validators.pattern(RegexPattern.NIP)]],
		buyerNip: [null, [Validators.required, Validators.pattern(RegexPattern.NIP)]],
		completionDate: [null, [Validators.required]],
		price: [null, [Validators.required, Validators.min(0)]],
		goods: [null, [Validators.required]],
	});

	ngOnInit(): void {
		this.unitService.getAllInvoiceUnits().subscribe(
			(data) => {
				this.units = data;
			},
			(error) => {
				console.error(error);
			},
		);
	}

	get f() {
		return this.invoiceForm.controls;
	}

	closeComponent() {
		this.closeInvoiceDetails.emit();
	}

	onInvoiceFormSubmit() {
		this.errors.clear();

		const goods = this.mapGoodViewToGood();

		if (this.errors.size > 0) {
			return;
		}

		const newInvoice = this._invoiceNr === '';
		const invoice: Invoice = {
			nr: this.invoiceForm.get('nr')?.value,
			restaurantId: newInvoice ? this.session.chosenRestaurant() : this.invoiceInfo.restaurantId,
			date: this.invoiceForm.get('date')?.value,
			buyerName: this.invoiceForm.get('buyerName')?.value,
			sellerName: this.invoiceForm.get('sellerName')?.value,
			buyerAddress: {
				city: this.invoiceForm.get('buyerCity')?.value,
				street: this.invoiceForm.get('buyerStreet')?.value,
				houseNr: this.invoiceForm.get('buyerHouseNr')?.value,
				flatNr: this.invoiceForm.get('buyerFlatNr')?.value,
				postcode: this.invoiceForm.get('buyerPostcode')?.value,
			},
			sellerAddress: {
				city: this.invoiceForm.get('sellerCity')?.value,
				street: this.invoiceForm.get('sellerStreet')?.value,
				houseNr: this.invoiceForm.get('sellerHouseNr')?.value,
				flatNr: this.invoiceForm.get('sellerFlatNr')?.value,
				postcode: this.invoiceForm.get('sellerPostcode')?.value,
			},
			buyerNip: this.invoiceForm.get('buyerNip')?.value,
			sellerNip: this.invoiceForm.get('sellerNip')?.value,
			completionDate: this.invoiceForm.get('completionDate')?.value,
			price: this.invoiceForm.get('price')?.value,
			goods: goods,
		};

		this.loading = true;

		if (!newInvoice) {
			this.invoiceService.updateInvoice(invoice, this._invoiceNr).subscribe(
				() => {
					this._invoiceNr = invoice.nr;
					this.loading = false;
					this.isSuccessful = true;
					this.saved.emit();
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
					this.invoiceForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
					console.error(error);
				},
			);
		} else {
			this.invoiceService.addInvoice(invoice).subscribe(
				() => {
					this.loading = false;
					this.form.resetForm();
					this.invoiceForm.reset({ goods: [] });
					this.isSuccessful = true;
					this.saved.emit();
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
					this.invoiceForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
					console.error(error);
				},
			);
		}
	}

	mapGoodViewToGood(): Good[] {
		const goods = this.invoiceForm.get('goods')?.value as GoodView[];

		return goods.map((el, index) => {
			const name = (el.ingredient ?? '').toString().trim();
			const ingredient = [...(this.ingredients ?? [])].find((entry) => entry[1] === name);

			if (!ingredient) {
				this.errors.set(`goods[${index}].ingredientId`, 'Nie znaleziono składnika o podanej nazwie.');
			}

			return {
				ingredientId: ingredient ? ingredient[0] : el.ingredientId,
				quantity: el.quantity,
				unitId: el.unitId,
				unitNetPrice: el.unitNetPrice,
				discount: el.discount,
				netPrice: el.netPrice,
				taxType: el.taxType,
				taxPrice: el.taxPrice,
			} as Good;
		});
	}

	removeGoodFromInvoice(index: number) {
		const goods = this.invoiceForm.get('goods')?.value;

		goods.splice(index, 1);
		this.invoiceForm.get('goods')?.setValue(goods);
	}

	addGoodToInvoice() {
		const goods = this.invoiceForm.get('goods')?.value;

		goods.push({
			id: -1,
			ingredientId: -1,
			ingredient: '',
			quantity: 0,
			unitId: -1,
			unit: null,
			unitNetPrice: 0,
			taxType: null,
			taxPrice: 0,
			netPrice: 0,
			discount: 0,
		} as GoodView);
		this.invoiceForm.get('goods')?.setValue(goods);
	}

	calculateTaxPrice(index: number) {
		const goods = this.invoiceForm.get('goods')?.value;

		if (goods) {
			const good = goods[index] as GoodView;
			const rate = good?.taxType ? TAX_RATES[good.taxType] : undefined;

			if (rate !== undefined && typeof good.netPrice === 'number') {
				good.taxPrice = Math.round(good.netPrice * rate * 100) / 100;
			}
		}
	}
}
