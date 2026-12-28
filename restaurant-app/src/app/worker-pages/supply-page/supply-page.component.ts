import { Component, inject, signal, TemplateRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { form, FormField, FormRoot, min, required } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faSearch, faCheck, faBoxOpen } from '@fortawesome/free-solid-svg-icons';
import { NgbModal, NgbModalRef, NgbTooltip } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { BusyDirective } from '../../directive/busy.directive';
import { FormFieldSelectDirective } from '../../directive/form-field-select.directive';
import { numberOf, textOf } from '../../forms/filters';
import { serverErrors } from '../../forms/server-errors';
import { hasVisibleErrors } from '../../forms/visible-errors';
import { SupplyChange } from '../../model/supply/supply-info';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { ListStateComponent } from '../../shared/list-state/list-state.component';
import { SupplyDraft, SupplyPageStore } from './supply-page.store';

const EMPTY_SUPPLY: SupplyDraft = { ingredientName: '', quantity: null, unitId: null };

/** A row's quantity and unit as typed, before the row is saved. */
type RowDraft = Pick<SupplyChange, 'quantity' | 'unitId'>;

@Component({
	selector: 'app-supply-page',
	templateUrl: './supply-page.component.html',
	styleUrls: ['./supply-page.component.scss'],
	providers: [SupplyPageStore],
	imports: [
		BusyDirective,
		TranslatePipe,
		FieldErrorsComponent,
		ListStateComponent,
		FormRoot,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		FaIconComponent,
		NgbTooltip,
	],
})
export class SupplyPageComponent {
	protected readonly store = inject(SupplyPageStore);
	protected readonly hasVisibleErrors = hasVisibleErrors;
	private modalService = inject(NgbModal);

	protected faSearch = faSearch;
	protected readonly faBoxOpen = faBoxOpen;
	protected faCheck = faCheck;
	/** The rows changed and not saved yet, by ingredient id. */
	protected readonly rowDrafts = signal(new Map<number, RowDraft>());
	protected readonly textOf = textOf;
	protected readonly numberOf = numberOf;
	private dialog: NgbModalRef | null = null;
	private readonly supply = signal<SupplyDraft>(EMPTY_SUPPLY);
	protected readonly supplyForm = form(
		this.supply,
		(path) => {
			required(path.ingredientName, { message: 'supply.page.form.ingredientName.required' });
			required(path.quantity, { message: 'supply.page.form.quantity.required' });
			min(path.quantity, 0, { message: 'supply.page.form.quantity.notNegative' });
			required(path.unitId, { message: 'supply.page.form.unit.required' });
		},
		{
			submission: {
				action: async (field) => {
					if (await this.store.add(field().value())) {
						this.dialog?.close();

						return undefined;
					}

					return serverErrors(
						this.store.errors(),
						{ ingredientName: field.ingredientName, quantity: field.quantity, unitId: field.unitId },
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	protected open(content: TemplateRef<unknown>): void {
		this.supplyForm().reset(EMPTY_SUPPLY);
		this.store.startNew();
		this.dialog = this.modalService.open(content, {});
	}

	protected changeRow(supply: SupplyChange, change: Partial<RowDraft>): void {
		const drafts = new Map(this.rowDrafts());

		drafts.set(supply.ingredientId, { ...this.rowOf(supply), ...change });
		this.rowDrafts.set(drafts);
		this.store.clearSaveMark();
	}

	/** The unit chosen in a row's list. */
	protected unitIdOf(event: Event): number {
		return Number(textOf(event));
	}

	protected saveSupplyState(supply: SupplyChange): void {
		void this.store.save({ ...supply, ...this.rowOf(supply) });
	}

	private rowOf(supply: SupplyChange): RowDraft {
		return this.rowDrafts().get(supply.ingredientId) ?? { quantity: supply.quantity, unitId: supply.unitId };
	}
}
