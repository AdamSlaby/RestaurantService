import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, ChangeDetectionStrategy, inject, viewChildren, TemplateRef } from '@angular/core';
import { UntypedFormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faEye, faMinus, faPenToSquare, faPlus, faXmark } from '@fortawesome/free-solid-svg-icons';
import {
	NgbModal,
	NgbAccordionDirective,
	NgbAccordionItem,
	NgbAccordionHeader,
	NgbAccordionToggle,
	NgbAccordionButton,
	NgbAccordionCollapse,
	NgbAccordionBody,
	NgbCollapse,
	NgbPagination,
	NgbTooltip,
	NgbActiveModal,
} from '@ng-bootstrap/ng-bootstrap';
import { Subscription } from 'rxjs';

import { NgbdSortableHeaderDirective } from 'src/app/directive/ngbd-sortable-header.directive';
import { Ingredient } from 'src/app/model/meal/ingredient';
import { MealFilters } from 'src/app/model/meal/meal-filters';
import { MealMenu } from 'src/app/model/meal/meal-menu';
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
import { IngredientView } from '../../model/meal/ingredient-view';
import { MealInfo } from '../../model/meal/meal-info';
import { MealListView } from '../../model/meal/meal-list-view';
import { Type } from '../../model/meal/type';
import { Unit } from '../../model/meal/unit';
import { MenuView } from '../../model/menu-view';
import { SortEvent } from '../../model/sort-event';
import { ErrorUtility } from '../../utility/error-utility';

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
		NgbAccordionDirective,
		NgbAccordionItem,
		NgbAccordionHeader,
		NgbAccordionToggle,
		NgbAccordionButton,
		NgbCollapse,
		NgbAccordionCollapse,
		NgbAccordionBody,
		CurrencyPipe,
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
	faMinus = faMinus;
	season = Season;
	chosenMeal!: string | null;
	chosenType: number | null = null;
	previousPage!: number;
	pageNr!: number;
	selectedMealId!: number;
	dishes: Record<string, string> = {};
	menuErrors: Record<string, string> = {};
	sortEvent: SortEvent | null = null;
	removeError: string | null = null;
	mealSaveError: string | null = null;
	typeName!: string;
	errors: Map<string, string> = new Map<string, string>();
	imageUrl?: string | null;
	correctType!: number;
	meal: MealInfo | null = null;
	newIngredients: IngredientView[] = [];
	chosenMealId!: number;
	mealData: FormData = new FormData();
	units!: Unit[];
	loading = false;
	ingredients!: IngredientInfo[];
	types!: Type[];
	mealList!: MealListView;
	menus!: MenuView[];
	mealForm = this.fb.group({
		type: [null, [Validators.required]],
		name: ['', [Validators.required, Validators.maxLength(30)]],
		price: ['', [Validators.required, Validators.min(0)]],
		image: [null],
		ingredients: [''],
	});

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
			(error) => {
				console.error(error);
			},
		);

		this.unitService.getAllUnits().subscribe(
			(data) => {
				this.units = data;
			},
			(error) => {
				console.error(error);
			},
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
			(error) => {
				console.error(error);
			},
		);
	}

	get f() {
		return this.mealForm.controls;
	}

	open(content: TemplateRef<unknown>) {
		this.modalService.open(content, {});
	}

	getAllIngredients() {
		this.ingredientService.getAllIngredients().subscribe(
			(data) => {
				this.ingredients = data;
			},
			(error) => {
				console.error(error);
			},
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
			(error) => {
				console.error(error);
			},
		);
	}

	addMeal(modal: TemplateRef<unknown>) {
		this.chosenMealId = -1;
		this.mealSaveError = null;
		this.mealForm.reset();
		this.newIngredients = [];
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
				(error) => {
					console.error(error);
				},
			);
		}
	}

	editMeal(id: number, modal: TemplateRef<unknown>) {
		this.chosenMealId = id;
		this.mealSaveError = null;
		this.mealService.getMealInfo(this.chosenMealId).subscribe(
			(data) => {
				this.meal = data;
				this.mealForm.patchValue({
					type: data.typeId,
					name: data.name,
					price: data.price,
					ingredients: data.ingredients as IngredientView[],
				});
				this.open(modal);
			},
			(error) => {
				console.error(error);
			},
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
				console.error(error);
			},
		);
	}

	openRemoveModal(id: number, removeMealForm: TemplateRef<unknown>) {
		this.selectedMealId = id;
		this.removeError = null;
		this.open(removeMealForm);
	}

	getMenuBySeason(season: string) {
		return this.menus.filter((el) => el.season === season)[0];
	}

	removeMealFromMenu(season: string, type: string, id: number) {
		const menu = this.menus.filter((el) => el.season === season)[0];

		delete this.menuErrors[season + type];
		this.menuService.removeMealFromMenu(menu.id, id).subscribe(
			() => {
				const mealArr = menu.mealMap.get(type);

				if (mealArr) {
					const index = mealArr.findIndex((el) => el.id === id);

					mealArr.splice(index, 1);
				}
			},
			(error) => {
				if (ErrorUtility.isRejection(error)) {
					this.menuErrors[season + type] = ErrorUtility.reason(error, 'Nie udało się usunąć posiłku z menu.');
				}

				console.error(error);
			},
		);
	}

	addMealToMenu(season: string, type: string) {
		const menu = this.menus.filter((el) => el.season === season)[0];

		delete this.menuErrors[season + type];

		const mealMenu: MealMenu = {
			meal: this.dishes[season + type],
			menuId: menu.id,
		};

		this.menuService.addMealToMenu(mealMenu).subscribe(
			() => {
				this.loadMenus();
			},
			(error) => {
				if (ErrorUtility.isRejection(error)) {
					this.menuErrors[season + type] = ErrorUtility.reason(error, 'Nie udało się dodać posiłku do menu.');
				}

				console.error(error);
			},
		);
	}

	addType() {
		this.errors.clear();
		this.typeService.addType(this.typeName).subscribe(
			(data) => {
				this.types.push(data);
			},
			(error) => {
				this.errors = MenuPageComponent.typeErrors(error, '');
				console.error(error);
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
				console.error(error);
			},
		);
	}

	getInvalidControl() {
		const controls = this.f;

		for (const name in controls) {
			if (controls[name].invalid) {
				console.log(controls[name]);
			}
		}

		return true;
	}

	onMealFormSubmit(modal: NgbActiveModal) {
		this.mealData = new FormData();
		this.errors.clear();
		this.mealSaveError = null;

		let resultArr: IngredientView[];

		this.mealData.set('name', this.mealForm.get('name')?.value);
		this.mealData.set('typeId', this.mealForm.get('type')?.value);
		this.mealData.set('price', this.mealForm.get('price')?.value);

		if (this.mealForm.get('image')?.value) {
			this.mealData.set('image', this.mealForm.get('image')?.value);
		}

		const value = this.mealForm.get('ingredients')?.value;

		for (const ingredient of this.newIngredients) {
			const ingredientInfo = this.ingredients.filter((el) => el.name === ingredient.name);

			if (ingredientInfo.length > 0) {
				ingredient.id = ingredientInfo[0].id;
			}
		}

		if (value instanceof Array) {
			resultArr = value.concat(this.newIngredients);
		} else {
			resultArr = this.newIngredients;
		}

		const ingredients = resultArr.map((el) => {
			return {
				id: el.id,
				name: el.name,
				amount: el.amount,
				unitId: el.unit.id,
			} as Ingredient;
		});

		this.mealData.set('ingredients', JSON.stringify(ingredients));
		this.loading = true;

		if (this.chosenMealId === -1) {
			this.mealService.addMeal(this.mealData).subscribe(
				() => {
					this.loading = false;
					this.imageUrl = null;
					this.mealForm.reset();
					this.newIngredients = [];
					this.getAllIngredients();
					this.getMealList(this.filters);
					modal.close();
				},
				(error) => {
					this.errors = MenuPageComponent.mealErrors(error);
					this.mealSaveError = this.errors.size > 0 ? null : 'Nie udało się zapisać posiłku.';
					this.mealForm.markAsPristine();
					this.loading = false;
					console.error(error);
				},
			);
		} else {
			this.mealService.updateMeal(this.mealData, this.chosenMealId).subscribe(
				() => {
					this.loading = false;
					this.imageUrl = null;
					this.getAllIngredients();
					this.mealForm.reset();
					this.newIngredients = [];
					this.getMealList(this.filters);
					modal.close();
				},
				(error) => {
					this.errors = MenuPageComponent.mealErrors(error);
					this.mealSaveError = this.errors.size > 0 ? null : 'Nie udało się zapisać posiłku.';
					this.mealForm.markAsPristine();
					this.loading = false;
					console.error(error);
				},
			);
		}
	}

	uploadPhoto($event: Event) {
		const file = $event.target instanceof HTMLInputElement ? $event.target.files?.[0] : undefined;

		if (file) {
			this.mealForm.patchValue({
				image: file,
			});

			const reader = new FileReader();

			reader.onload = () => {
				this.imageUrl = reader.result as string;
			};
			reader.readAsDataURL(file);
		} else {
			this.mealForm.patchValue({
				image: null,
			});
		}
	}

	addMealIngredient() {
		this.newIngredients.push({
			id: -1,
			name: '',
			amount: null,
			unit: this.units[0],
		} as IngredientView);
	}

	removeIngredient(ingredient: IngredientView) {
		const index = this.newIngredients.findIndex((el) => el === ingredient);

		this.newIngredients.splice(index, 1);
	}

	removeExistingIngredient(ingredient: IngredientView) {
		if (!this.meal) {
			return;
		}

		const ingredients = this.meal.ingredients;
		const index = ingredients.findIndex((el) => el === ingredient);

		ingredients.splice(index, 1);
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

	private static mealErrors(error: HttpErrorResponse): Map<string, string> {
		return new Map(
			[...ErrorUtility.fieldErrors(error)].map(([field, message]) => [
				field.replace(/^ingredient\[/, 'ingredients['),
				message,
			]),
		);
	}
}
