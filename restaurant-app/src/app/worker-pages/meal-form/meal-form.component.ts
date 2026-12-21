import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';

import { IngredientInfo } from '../../model/meal/ingredient-info';
import { IngredientView } from '../../model/meal/ingredient-view';
import { MealInfo } from '../../model/meal/meal-info';
import { Type } from '../../model/meal/type';
import { Unit } from '../../model/meal/unit';
import { MealFormStore } from './meal-form.store';

/** The contents of the meal dialog: a new meal (`mealId` -1) or the given one, with its ingredients and picture. */
@Component({
	selector: 'app-meal-form',
	templateUrl: './meal-form.component.html',
	styleUrls: ['./meal-form.component.scss'],
	providers: [MealFormStore],
	imports: [ReactiveFormsModule, FormsModule, FaIconComponent],
})
export class MealFormComponent implements OnInit {
	protected readonly store = inject(MealFormStore);
	private fb = inject(FormBuilder);

	public readonly modal = input.required<NgbActiveModal>();
	public readonly mealId = input.required<number>();
	public readonly meal = input.required<MealInfo | null>();
	public readonly types = input.required<Type[]>();
	public readonly units = input.required<Unit[]>();
	public readonly ingredients = input.required<IngredientInfo[]>();
	/** After the backend has accepted the meal, before the dialog closes. */
	public readonly saved = output<void>();

	protected faPlus = faPlus;
	protected faMinus = faMinus;
	protected readonly imageUrl = signal<string | null>(null);
	/** The meal's own ingredients as the dialog edits them; a copy, so the meal shown elsewhere stays as loaded. */
	protected readonly existingIngredients = signal<IngredientView[]>([]);
	protected readonly newIngredients = signal<IngredientView[]>([]);
	protected mealForm = this.fb.group({
		type: this.fb.control<number | null>(null, [Validators.required]),
		name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(30)]),
		price: this.fb.control<number | null>(null, [Validators.required, Validators.min(0)]),
		image: this.fb.control<File | null>(null),
	});

	public ngOnInit(): void {
		const meal = this.meal();

		if (meal) {
			this.mealForm.patchValue({ type: meal.typeId, name: meal.name, price: meal.price });
			this.existingIngredients.set(
				meal.ingredients.map((ingredient) => ({ ...ingredient, unit: { ...ingredient.unit } })),
			);
		}
	}

	protected get chosenMealId(): number {
		return this.mealId();
	}

	protected get f() {
		return this.mealForm.controls;
	}

	protected async onMealFormSubmit(): Promise<void> {
		const known = new Map(this.ingredients().map((ingredient) => [ingredient.name, ingredient.id]));
		const added = this.newIngredients().map((ingredient) => ({
			...ingredient,
			id: known.get(ingredient.name) ?? ingredient.id,
		}));
		const ingredients = [...(this.chosenMealId === -1 ? [] : this.existingIngredients()), ...added].map(
			(ingredient) => ({
				id: ingredient.id,
				name: ingredient.name,
				amount: ingredient.amount,
				unitId: ingredient.unit.id,
			}),
		);
		const { type, name, price, image } = this.mealForm.getRawValue();

		if (await this.store.save({ name, typeId: type, price, image, ingredients }, this.chosenMealId)) {
			this.imageUrl.set(null);
			this.mealForm.reset();
			this.newIngredients.set([]);
			this.saved.emit();
			this.modal().close();
		} else {
			this.mealForm.markAsPristine();
		}
	}

	protected uploadPhoto($event: Event): void {
		const file = $event.target instanceof HTMLInputElement ? $event.target.files?.[0] : undefined;

		if (file) {
			this.mealForm.patchValue({ image: file });

			const reader = new FileReader();

			reader.onload = (): void => {
				this.imageUrl.set(typeof reader.result === 'string' ? reader.result : null);
			};
			reader.readAsDataURL(file);
		} else {
			this.mealForm.patchValue({ image: null });
		}
	}

	protected addMealIngredient(): void {
		this.newIngredients.update((ingredients) => [
			...ingredients,
			{ id: -1, name: '', amount: null, unit: this.units()[0] },
		]);
	}

	protected removeIngredient(ingredient: IngredientView): void {
		this.newIngredients.update((ingredients) => ingredients.filter((candidate) => candidate !== ingredient));
	}

	protected removeExistingIngredient(ingredient: IngredientView): void {
		this.existingIngredients.update((ingredients) => ingredients.filter((candidate) => candidate !== ingredient));
	}
}
