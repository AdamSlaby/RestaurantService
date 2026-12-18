import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, ChangeDetectionStrategy, inject, viewChildren, TemplateRef } from '@angular/core';
import { UntypedFormBuilder, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faPenToSquare, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbModal, NgbPagination, NgbTooltip, NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';

import { NgbdSortableHeaderDirective } from 'src/app/directive/ngbd-sortable-header.directive';
import { MealFilters } from 'src/app/model/meal/meal-filters';
import { MealShortView } from 'src/app/model/meal/meal-short-view';
import { Season } from 'src/app/model/season';
import { SortDirection } from 'src/app/model/sort-direction';
import { IngredientService } from 'src/app/service/ingredient.service';
import { MealService } from 'src/app/service/meal.service';
import { MenuService } from 'src/app/service/menu.service';
import { TypeService } from 'src/app/service/type.service';
import { UnitService } from 'src/app/service/unit.service';

import { NgbdSortableHeaderDirective as NgbdSortableHeaderDirective_1 } from '../../directive/ngbd-sortable-header.directive';
import { IngredientInfo } from '../../model/meal/ingredient-info';
import { MealInfo } from '../../model/meal/meal-info';
import { MealListView } from '../../model/meal/meal-list-view';
import { Type } from '../../model/meal/type';
import { Unit } from '../../model/meal/unit';
import { MenuView } from '../../model/menu-view';
import { SortEvent } from '../../model/sort-event';
import { ErrorUtility } from '../../utility/error-utility';
import { MealFormComponent } from '../meal-form/meal-form.component';
import { SeasonMenuComponent } from '../season-menu/season-menu.component';

@Component({
	selector: 'app-menu-page',
	templateUrl: './menu-page.component.html',
	styleUrls: ['./menu-page.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [
		ReactiveFormsModule,
		FormsModule,
		FaIconComponent,
		NgbdSortableHeaderDirective_1,
		NgbTooltip,
		NgbPagination,
		CurrencyPipe,
		SeasonMenuComponent,
		MealFormComponent,
	],
})
export class MenuPageComponent implements OnInit {
	private listRequest?: Subscription;
	private modalService = inject(NgbModal);
	private fb = inject(UntypedFormBuilder);
	private ingredientService = inject(IngredientService);
	private mealService = inject(MealService);
	private menuService = inject(MenuService);
	private typeService = inject(TypeService);
	private unitService = inject(UnitService);

	readonly headers = viewChildren(NgbdSortableHeaderDirective);
	faPlus = faPlus;
	faEye = faEye;
	faPenToSquare = faPenToSquare;
	faXmark = faXmark;
	season = Season;
	chosenMeal!: string | null;
	chosenType: number | null = null;
	previousPage!: number;
	pageNr!: number;
	selectedMealId!: number;
	sortEvent: SortEvent | null = null;
	removeError: string | null = null;
	typeName!: string;
	errors: Map<string, string> = new Map<string, string>();
	correctType!: number;
	meal: MealInfo | null = null;
	chosenMealId!: number;
	units!: Unit[];
	ingredients!: IngredientInfo[];
	types!: Type[];
	mealList!: MealListView;
	menus!: MenuView[];

	ngOnInit(): void {
		this.pageNr = 1;
		this.previousPage = 1;
		this.getAllIngredients();

		this.getMealList(this.filters);

		this.loadMenus();

		this.typeService.getAllTypes().subscribe(
			(data) => {
				this.types = data;
			},
			() => undefined,
		);

		this.unitService.getAllUnits().subscribe(
			(data) => {
				this.units = data;
			},
			() => undefined,
		);
	}

	loadMenus() {
		this.menuService.getAllMenus().subscribe(
			(data) => {
				this.menus = data;
				this.menus.forEach((el) => {
					el.mealMap = new Map<string, MealShortView[]>(Object.entries(el.mealMap));
				});
			},
			() => undefined,
		);
	}

	open(content: TemplateRef<unknown>) {
		this.modalService.open(content, {});
	}

	getAllIngredients() {
		this.ingredientService.getAllIngredients().subscribe(
			(data) => {
				this.ingredients = data;
			},
			() => undefined,
		);
	}

	filterMeals() {
		this.pageNr = 1;
		this.previousPage = 1;

		const filters = this.filters;

		filters.pageNr = 0;
		this.getMealList(filters);
	}

	resetFilters() {
		this.chosenType = null;
		this.chosenMeal = null;
		this.pageNr = 1;
		this.previousPage = 1;
		this.sortEvent = null;
		this.headers().forEach((header) => (header.direction = SortDirection.EMPTY));
		this.getMealList(this.filters);
	}

	getMealList(filters: MealFilters) {
		this.listRequest?.unsubscribe();
		this.listRequest = this.mealService.getMeals(filters).subscribe(
			(data) => {
				this.mealList = data;
			},
			() => undefined,
		);
	}

	addMeal(modal: TemplateRef<unknown>) {
		this.chosenMealId = -1;
		this.open(modal);
	}

	addMealType(modal: TemplateRef<unknown>) {
		this.open(modal);
	}

	onSort($event: SortEvent) {
		this.headers()
			.filter((header) => header.sortable() !== $event.column)
			.forEach((header) => (header.direction = SortDirection.EMPTY));
		this.sortEvent = $event;
		this.getMealList(this.filters);
	}

	loadPage(page: number) {
		const filters = this.filters;

		filters.pageNr = page - 1;

		if (this.previousPage !== this.pageNr) {
			this.listRequest?.unsubscribe();
			this.listRequest = this.mealService.getMeals(filters).subscribe(
				(data) => {
					this.previousPage = this.pageNr;
					this.pageNr = page;
					this.mealList = data;
				},
				() => undefined,
			);
		}
	}

	editMeal(id: number, modal: TemplateRef<unknown>) {
		this.chosenMealId = id;
		this.mealService.getMealInfo(this.chosenMealId).subscribe(
			(data) => {
				this.meal = data;
				this.open(modal);
			},
			() => undefined,
		);
	}

	removeMeal(modal: NgbActiveModal) {
		this.mealService.deleteMeal(this.selectedMealId).subscribe(
			() => {
				const meals = this.mealList.meals;
				const index = meals.findIndex((el) => el.id === this.selectedMealId);

				meals.splice(index, 1);
				modal.close();
			},
			(error) => {
				this.removeError = ErrorUtility.reason(error, 'Nie udało się usunąć posiłku.');
			},
		);
	}

	openRemoveModal(id: number, removeMealForm: TemplateRef<unknown>) {
		this.selectedMealId = id;
		this.removeError = null;
		this.open(removeMealForm);
	}

	getMenuBySeason(season: string): MenuView | undefined {
		return this.menus?.find((el) => el.season === season);
	}

	onMealSaved() {
		this.getAllIngredients();
		this.getMealList(this.filters);
	}

	addType() {
		this.errors.clear();
		this.typeService.addType(this.typeName).subscribe(
			(data) => {
				this.types.push(data);
			},
			(error) => {
				this.errors = MenuPageComponent.typeErrors(error, '');
			},
		);
	}

	editType(type: Type, index: number) {
		this.errors.clear();
		this.correctType = -1;
		this.typeService.updateType(type.name, type.id).subscribe(
			() => {
				this.correctType = index;
			},
			(error) => {
				this.errors = MenuPageComponent.typeErrors(error, index.toString());
			},
		);
	}

	get filters(): MealFilters {
		return {
			mealName: this.chosenMeal,
			typeId: this.chosenType,
			sortEvent: this.sortEvent,
			pageNr: this.pageNr - 1,
		};
	}

	private static typeErrors(error: HttpErrorResponse, suffix: string): Map<string, string> {
		const errors = ErrorUtility.fieldErrors(error);
		const messages = errors.size > 0 ? errors : new Map([['type', 'Nie udało się zapisać typu.']]);

		return new Map([...messages].map(([field, message]) => [field + suffix, message]));
	}
}
