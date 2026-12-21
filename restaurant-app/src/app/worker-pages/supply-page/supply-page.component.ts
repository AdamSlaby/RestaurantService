import { Component, inject, signal, TemplateRef } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faSearch, faCheck } from '@fortawesome/free-solid-svg-icons';
import { NgbModal, NgbTooltip, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { SupplyChange } from '../../model/supply/supply-info';
import { SupplyPageStore } from './supply-page.store';

/** A row's quantity and unit as typed, before the row is saved. */
type RowDraft = Pick<SupplyChange, 'quantity' | 'unitId'>;

@Component({
	selector: 'app-supply-page',
	templateUrl: './supply-page.component.html',
	styleUrls: ['./supply-page.component.scss'],
	providers: [SupplyPageStore],
	imports: [ReactiveFormsModule, FormsModule, FaIconComponent, NgbTooltip],
})
export class SupplyPageComponent {
	protected readonly store = inject(SupplyPageStore);
	private modalService = inject(NgbModal);
	private fb = inject(FormBuilder);

	protected faSearch = faSearch;
	protected faCheck = faCheck;
	/** The rows changed and not saved yet, by ingredient id. */
	protected readonly rowDrafts = signal(new Map<number, RowDraft>());
	protected supplyForm = this.fb.group({
		ingredientName: this.fb.nonNullable.control('', [Validators.required]),
		quantity: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
		unit: this.fb.control<number | null>(null, [Validators.required]),
	});

	protected get f() {
		return this.supplyForm.controls;
	}

	protected open(content: TemplateRef<unknown>): void {
		this.supplyForm.reset();
		this.store.startNew();
		this.modalService.open(content, {});
	}

	protected changeRow(supply: SupplyChange, change: Partial<RowDraft>): void {
		const drafts = new Map(this.rowDrafts());

		drafts.set(supply.ingredientId, { ...this.rowOf(supply), ...change });
		this.rowDrafts.set(drafts);
		this.store.clearSaveMark();
	}

	protected saveSupplyState(supply: SupplyChange): void {
		void this.store.save({ ...supply, ...this.rowOf(supply) });
	}

	protected async onIngredientFormSubmit(modal: NgbActiveModal): Promise<void> {
		if (await this.store.add(this.supplyForm.getRawValue())) {
			modal.close();
		} else {
			this.supplyForm.markAsPristine();
		}
	}

	private rowOf(supply: SupplyChange): RowDraft {
		return this.rowDrafts().get(supply.ingredientId) ?? { quantity: supply.quantity, unitId: supply.unitId };
	}
}
