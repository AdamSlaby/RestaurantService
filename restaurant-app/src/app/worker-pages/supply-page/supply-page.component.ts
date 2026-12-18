import { Component, OnInit, ChangeDetectionStrategy, inject, TemplateRef } from '@angular/core';
import { UntypedFormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faSearch, faCheck } from '@fortawesome/free-solid-svg-icons';
import { NgbModal, NgbTooltip, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { IngredientService } from 'src/app/service/ingredient.service';
import { SupplyService } from 'src/app/service/supply.service';
import { UnitService } from 'src/app/service/unit.service';

import { Unit } from '../../model/meal/unit';
import { NewSupply } from '../../model/supply/new-supply';
import { SupplyInfo } from '../../model/supply/supply-info';
import { SessionService } from '../../service/session.service';
import { ErrorUtility } from '../../utility/error-utility';

@Component({
	selector: 'app-supply-page',
	templateUrl: './supply-page.component.html',
	styleUrls: ['./supply-page.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [ReactiveFormsModule, FormsModule, FaIconComponent, NgbTooltip],
})
export class SupplyPageComponent implements OnInit {
	private session = inject(SessionService);
	private modalService = inject(NgbModal);
	private fb = inject(UntypedFormBuilder);
	private supplyService = inject(SupplyService);
	private ingredientService = inject(IngredientService);
	private unitService = inject(UnitService);

	faSearch = faSearch;
	faCheck = faCheck;
	chosenIngredient!: string;
	supplies!: SupplyInfo[];
	suppliesCopy!: SupplyInfo[];
	loading = false;
	restaurantChosen = this.session.chosenRestaurant() !== null;
	savedSupplyId: number | null = null;
	saveStatus = '';
	ingredients!: Map<number, string>;
	errors: Map<string, string> = new Map<string, string>();
	saveError: string | null = null;
	units!: Unit[];
	supplyForm = this.fb.group({
		ingredientName: ['', [Validators.required]],
		quantity: [null, [Validators.required, Validators.min(0)]],
		unit: [null, [Validators.required]],
	});

	ngOnInit(): void {
		const restaurantId = this.session.chosenRestaurant();

		if (restaurantId === null) {
			return;
		}

		this.supplyService.getAllSupplies(restaurantId).subscribe(
			(data) => {
				this.supplies = data;
				this.ingredientService.getAllIngredientsMap().subscribe(
					(data) => {
						const map = Object.entries(data);

						this.ingredients = new Map<number, string>();
						map.forEach((value) => this.ingredients.set(Number.parseInt(value[0]), value[1]));
						this.supplies.forEach((el) => (el.ingredientName = this.ingredients.get(el.ingredientId)));
						this.suppliesCopy = [...this.supplies];
					},
					(error) => {
						console.error(error);
					},
				);
			},
			(error) => {
				console.error(error);
			},
		);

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
		return this.supplyForm.controls;
	}

	open(content: TemplateRef<unknown>) {
		this.supplyForm.reset();
		this.errors.clear();
		this.saveError = null;
		this.modalService.open(content, {});
	}

	filterIngredientList() {
		this.clearSaveMark();

		const typed = (this.chosenIngredient ?? '').toLowerCase();

		this.suppliesCopy = this.supplies.filter((el) => (el.ingredientName ?? '').toLocaleLowerCase().includes(typed));
	}

	clearSaveMark() {
		this.savedSupplyId = null;
		this.saveStatus = '';
	}

	saveSupplyState(index: number) {
		const supply = this.suppliesCopy[index];

		this.clearSaveMark();
		this.errors.clear();
		this.supplyService.updateSupply(supply).subscribe(
			() => {
				this.savedSupplyId = supply.ingredientId;
				this.saveStatus = 'Zapisano: ' + supply.ingredientName;
			},
			(error) => {
				console.error(error);
				this.errors = new Map(
					[...ErrorUtility.fieldErrors(error)].map(([field, message]) => [
						field + supply.ingredientId,
						message,
					]),
				);
			},
		);
	}

	onIngredientFormSubmit(modal: NgbActiveModal) {
		this.errors.clear();
		this.saveError = null;

		const supply: NewSupply = {
			restaurantId: this.session.chosenRestaurant(),
			ingredientName: this.supplyForm.get('ingredientName')?.value,
			quantity: this.supplyForm.get('quantity')?.value,
			unitId: this.supplyForm.get('unit')?.value,
		};

		this.loading = true;
		this.supplyService.addSupply(supply).subscribe(
			(data) => {
				this.loading = false;
				this.supplies.push({ ...data, ingredientName: supply.ingredientName });
				this.filterIngredientList();
				modal.close();
			},
			(error) => {
				this.errors = ErrorUtility.fieldErrors(error, { unitId: 'unit' });
				this.saveError = this.errors.size > 0 ? null : 'Nie udało się dodać składnika.';
				this.supplyForm.markAsPristine();
				this.loading = false;
				console.error(error);
			},
		);
	}

	removeSupply(index: number) {
		this.suppliesCopy.splice(index, 1);
		this.supplies.splice(index, 1);
	}
}
