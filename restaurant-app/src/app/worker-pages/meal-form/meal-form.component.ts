import { HttpErrorResponse } from '@angular/common/http';
import { Component, ChangeDetectionStrategy, OnInit, inject, input, output } from '@angular/core';
import { UntypedFormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { Ingredient } from '../../model/meal/ingredient';
import { IngredientInfo } from '../../model/meal/ingredient-info';
import { IngredientView } from '../../model/meal/ingredient-view';
import { MealInfo } from '../../model/meal/meal-info';
import { Type } from '../../model/meal/type';
import { Unit } from '../../model/meal/unit';
import { MealService } from '../../service/meal.service';
import { ErrorUtility } from '../../utility/error-utility';

/** The contents of the meal dialog: a new meal (`mealId` -1) or the given one, with its ingredients and picture. */
@Component({
	selector: 'app-meal-form',
	templateUrl: './meal-form.component.html',
	styleUrls: ['./meal-form.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [ReactiveFormsModule, FormsModule, FaIconComponent],
})
export class MealFormComponent implements OnInit {
	private fb = inject(UntypedFormBuilder);
	private mealService = inject(MealService);

	readonly modal = input.required<NgbActiveModal>();
	readonly mealId = input.required<number>();
	readonly meal = input.required<MealInfo | null>();
	readonly types = input.required<Type[]>();
	readonly units = input.required<Unit[]>();
	readonly ingredients = input.required<IngredientInfo[]>();
	/** After the backend has accepted the meal, before the dialog closes. */
	readonly saved = output<void>();

	faPlus = faPlus;
	faMinus = faMinus;
	errors: Map<string, string> = new Map<string, string>();
	mealSaveError: string | null = null;
	imageUrl?: string | null;
	newIngredients: IngredientView[] = [];
	mealData: FormData = new FormData();
	loading = false;
	mealForm = this.fb.group({
		type: [null, [Validators.required]],
		name: ['', [Validators.required, Validators.maxLength(30)]],
		price: ['', [Validators.required, Validators.min(0)]],
		image: [null],
		ingredients: [''],
	});

	ngOnInit(): void {
		const meal = this.meal();

		if (meal) {
			this.mealForm.patchValue({
				type: meal.typeId,
				name: meal.name,
				price: meal.price,
				ingredients: meal.ingredients,
			});
		}
	}

	protected get chosenMealId(): number {
		return this.mealId();
	}

	get f() {
		return this.mealForm.controls;
	}

	onMealFormSubmit() {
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
			const ingredientInfo = this.ingredients().filter((el) => el.name === ingredient.name);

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
					this.saved.emit();
					this.modal().close();
				},
				(error) => {
					this.errors = MealFormComponent.mealErrors(error);
					this.mealSaveError = this.errors.size > 0 ? null : 'Nie udało się zapisać posiłku.';
					this.mealForm.markAsPristine();
					this.loading = false;
				},
			);
		} else {
			this.mealService.updateMeal(this.mealData, this.chosenMealId).subscribe(
				() => {
					this.loading = false;
					this.imageUrl = null;
					this.mealForm.reset();
					this.newIngredients = [];
					this.saved.emit();
					this.modal().close();
				},
				(error) => {
					this.errors = MealFormComponent.mealErrors(error);
					this.mealSaveError = this.errors.size > 0 ? null : 'Nie udało się zapisać posiłku.';
					this.mealForm.markAsPristine();
					this.loading = false;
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
			unit: this.units()[0],
		} as IngredientView);
	}

	removeIngredient(ingredient: IngredientView) {
		const index = this.newIngredients.findIndex((el) => el === ingredient);

		this.newIngredients.splice(index, 1);
	}

	removeExistingIngredient(ingredient: IngredientView) {
		const meal = this.meal();

		if (!meal) {
			return;
		}

		const ingredients = meal.ingredients;
		const index = ingredients.findIndex((el) => el === ingredient);

		ingredients.splice(index, 1);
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
