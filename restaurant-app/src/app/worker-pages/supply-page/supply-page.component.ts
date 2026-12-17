import { NgIf, NgFor, NgClass } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { UntypedFormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faSearch, faCheck } from '@fortawesome/free-solid-svg-icons';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { NgbTooltip } from '@ng-bootstrap/ng-bootstrap/tooltip';

import { IngredientService } from 'src/app/service/ingredient.service';
import { SupplyService } from 'src/app/service/supply.service';
import { UnitService } from 'src/app/service/unit.service';

import { Unit } from '../../model/meal/unit';
import { NewSupply } from '../../model/supply/new-supply';
import { SupplyInfo } from '../../model/supply/supply-info';
import { chosenRestaurantId } from '../../utility/chosen-restaurant';

@Component({
	selector: 'app-supply-page',
	templateUrl: './supply-page.component.html',
	styleUrls: ['./supply-page.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [NgIf, ReactiveFormsModule, FormsModule, FaIconComponent, NgFor, NgClass, NgbTooltip],
})
export class SupplyPageComponent implements OnInit {
	faSearch = faSearch;
	faCheck = faCheck;
	chosenIngredient!: string;
	supplies!: SupplyInfo[];
	suppliesCopy!: SupplyInfo[];
	loading = false;
	restaurantChosen = chosenRestaurantId() !== null;
	savedSupplyId: number | null = null;
	saveStatus = '';
	ingredients!: Map<number, string>;
	errors: Map<string, string> = new Map<string, string>();
	units!: Unit[];
	supplyForm = this.fb.group({
		ingredientName: ['', [Validators.required]],
		quantity: [null, [Validators.required, Validators.min(0)]],
		unit: [null, [Validators.required]],
	});

	constructor(
		private modalService: NgbModal,
		private fb: UntypedFormBuilder,
		private supplyService: SupplyService,
		private ingredientService: IngredientService,
		private unitService: UnitService,
	) {}

	ngOnInit(): void {
		const restaurantId = chosenRestaurantId();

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

	open(content: any) {
		this.supplyForm.reset();
		this.errors.clear();
		this.modalService.open(content, {});
	}

	filterIngredientList() {
		this.clearSaveMark();

		const typed = (this.chosenIngredient ?? '').toLowerCase();

		this.suppliesCopy = this.supplies.filter((el) => el.ingredientName.toLocaleLowerCase().includes(typed));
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
					Object.entries(error.error ?? {}).map(([k, v]) => [k + supply.ingredientId, v as string]),
				);
			},
		);
	}

	onIngredientFormSubmit(modal: any) {
		this.errors.clear();

		const supply: NewSupply = {
			restaurantId: chosenRestaurantId(),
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
				this.errors = new Map(
					Object.entries(error.error ?? {}).map(([k, v]) => [k === 'unitId' ? 'unit' : k, v as string]),
				);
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
