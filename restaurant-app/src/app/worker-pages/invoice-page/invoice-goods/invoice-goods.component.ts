import { KeyValuePipe } from '@angular/common';
import { Component, effect, input, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FieldTree, FormField } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { FormFieldSelectDirective } from '../../../directive/form-field-select.directive';
import { TaxRate } from '../../../model/invoice/tax-rate';
import { TaxType } from '../../../model/invoice/tax-type';
import { Unit } from '../../../model/meal/unit';
import { FieldErrorsComponent } from '../../../shared/field-errors/field-errors.component';
import { GoodDraft } from '../invoice-form/invoice-form.store';

/** An empty good, added at the end of the list. */
function emptyGood(): GoodDraft {
	return {
		ingredientId: -1,
		ingredient: '',
		quantity: 0,
		unitId: -1,
		unitNetPrice: 0,
		taxType: null,
		taxPrice: 0,
		netPrice: 0,
		discount: 0,
	};
}

/** A good's net price and tax type, the two values its tax amount follows. */
interface TaxBasis {
	netPrice: number | null;
	taxType: TaxType | null;
}

/** The goods of the invoice form, kept in the parent form's `goods` field. */
@Component({
	selector: 'app-invoice-goods',
	templateUrl: './invoice-goods.component.html',
	styleUrls: ['./invoice-goods.component.scss'],
	imports: [
		TranslatePipe,
		FieldErrorsComponent,
		FaIconComponent,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		NgbTooltip,
		KeyValuePipe,
	],
})
export class InvoiceGoodsComponent {
	public readonly goods = input.required<FieldTree<GoodDraft[]>>();
	public readonly ingredients = input.required<Map<number, string> | null>();
	public readonly units = input.required<Unit[]>();
	public readonly taxRates = input.required<TaxRate[]>();

	protected faXmark = faXmark;
	protected faPlus = faPlus;
	/** Each good's net price and tax type as last seen, by the good's field, so only a change of them recalculates. */
	private readonly taxBases = new WeakMap<object, TaxBasis>();

	constructor() {
		this.keepTaxPriceInStepWithNetPriceAndTaxType();
	}

	protected removeGoodFromInvoice(index: number): void {
		this.goods()().value.update((goods) => goods.filter((_good, position) => position !== index));
	}

	protected addGoodToInvoice(): void {
		this.goods()().value.update((goods) => [...goods, emptyGood()]);
	}

	private keepTaxPriceInStepWithNetPriceAndTaxType(): void {
		effect(() => {
			for (const good of this.goods()) {
				const basis = { netPrice: good.netPrice().value(), taxType: good.taxType().value() };
				const seen = this.taxBases.get(good);

				this.taxBases.set(good, basis);

				if (seen && (seen.netPrice !== basis.netPrice || seen.taxType !== basis.taxType)) {
					const rate = this.taxRates().find((tax) => tax.type === basis.taxType)?.rate;

					if (rate !== undefined && basis.netPrice !== null) {
						const taxPrice = Math.round(basis.netPrice * rate * 100) / 100;

						untracked(() => good.taxPrice().value.set(taxPrice));
					}
				}
			}
		});
	}
}
