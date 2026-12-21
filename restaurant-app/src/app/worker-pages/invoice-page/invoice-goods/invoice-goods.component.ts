import { KeyValuePipe } from '@angular/common';
import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { FormGroupDirective, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap';

import { GoodView } from '../../../model/invoice/good-view';
import { Unit } from '../../../model/meal/unit';

const TAX_RATES: Record<string, number> = { A: 0.23, B: 0.08, C: 0.05, D: 0, E: 0 };

/** An empty good, added at the end of the list. */
function emptyGood(): GoodView {
	return {
		id: -1,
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

/** The goods of the invoice form, kept in the parent form's `goods` control. */
@Component({
	selector: 'app-invoice-goods',
	templateUrl: './invoice-goods.component.html',
	styleUrls: ['./invoice-goods.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [FaIconComponent, FormsModule, NgbTooltip, KeyValuePipe],
})
export class InvoiceGoodsComponent {
	protected readonly form = inject(FormGroupDirective);

	public readonly ingredients = input.required<Map<number, string> | null>();
	public readonly units = input.required<Unit[]>();
	public readonly errors = input.required<Map<string, string>>();

	protected faXmark = faXmark;
	protected faPlus = faPlus;
	protected taxTypes = Object.keys(TAX_RATES);

	protected get f() {
		return this.form.form.controls;
	}

	protected removeGoodFromInvoice(index: number): void {
		const goods: GoodView[] = this.f['goods'].value;

		this.f['goods'].setValue(goods.filter((_good, position) => position !== index));
	}

	protected addGoodToInvoice(): void {
		const goods: GoodView[] = this.f['goods'].value;

		this.f['goods'].setValue([...goods, emptyGood()]);
	}

	protected calculateTaxPrice(index: number): void {
		const goods = this.f['goods'].value;

		if (goods) {
			const good = goods[index] as GoodView;
			const rate = good?.taxType ? TAX_RATES[good.taxType] : undefined;

			if (rate !== undefined && typeof good.netPrice === 'number') {
				good.taxPrice = Math.round(good.netPrice * rate * 100) / 100;
			}
		}
	}
}
