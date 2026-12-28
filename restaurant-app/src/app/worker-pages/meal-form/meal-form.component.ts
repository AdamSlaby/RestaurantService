import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FieldTree, form, FormField, FormRoot, min, required } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faMinus, faPlus } from '@fortawesome/free-solid-svg-icons';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { BusyDirective } from '../../directive/busy.directive';
import { FormFieldSelectDirective } from '../../directive/form-field-select.directive';
import { notLongerThan } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { hasVisibleErrors } from '../../forms/visible-errors';
import { IngredientInfo } from '../../model/meal/ingredient-info';
import { MealInfo } from '../../model/meal/meal-info';
import { Type } from '../../model/meal/type';
import { Unit } from '../../model/meal/unit';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { MealFormStore } from './meal-form.store';

/** An ingredient as the dialog edits it: a new one has the id -1 until the save finds it by its name. */
interface IngredientDraft {
	id: number;
	name: string;
	amount: number | null;
	unitId: number | null;
}

/** What the dialog edits; the picture is a file, kept next to the form, since a form model holds plain values only. */
interface MealDraftForm {
	typeId: number | null;
	name: string;
	price: number | null;
	ingredients: IngredientDraft[];
}

const EMPTY_MEAL: MealDraftForm = { typeId: null, name: '', price: null, ingredients: [] };

/** The backend's messages without the picture's, which the picture's own field shows. */
function withoutImage(errors: ReadonlyMap<string, string>): Map<string, string> {
	return new Map([...errors].filter(([field]) => field !== 'image'));
}

/** The backend's names of each ingredient's fields (`ingredients[0].name` …), with the field that shows them. */
function ingredientFields(field: FieldTree<MealDraftForm>, count: number): Record<string, FieldTree<unknown>> {
	const entries = Array.from({ length: count }, (_row, i): [string, FieldTree<unknown>][] => {
		const ingredient = field.ingredients[i];

		return [
			[`ingredients[${i}].name`, ingredient.name],
			[`ingredients[${i}].amount`, ingredient.amount],
			[`ingredients[${i}].unitId`, ingredient.unitId],
		];
	});

	return Object.fromEntries(entries.flat());
}

/** The contents of the meal dialog: a new meal (`mealId` -1) or the given one, with its ingredients and picture. */
@Component({
	selector: 'app-meal-form',
	templateUrl: './meal-form.component.html',
	styleUrls: ['./meal-form.component.scss'],
	providers: [MealFormStore],
	imports: [
		BusyDirective,
		TranslatePipe,
		FieldErrorsComponent,
		FormRoot,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		FaIconComponent,
	],
})
export class MealFormComponent implements OnInit {
	protected readonly store = inject(MealFormStore);
	protected readonly hasVisibleErrors = hasVisibleErrors;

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
	protected readonly image = signal<File | null>(null);
	private readonly draft = signal<MealDraftForm>(EMPTY_MEAL);
	protected readonly mealForm = form(
		this.draft,
		(path) => {
			required(path.typeId, { message: 'menuEditor.mealForm.type.required' });
			required(path.name, { message: 'menuEditor.mealForm.name.required' });
			notLongerThan(path.name, 30, 'menuEditor.mealForm.name.tooLong');
			required(path.price, { message: 'menuEditor.mealForm.price.required' });
			min(path.price, 0, { message: 'menuEditor.mealForm.price.notNegative' });
		},
		{
			submission: {
				action: async (field) => {
					const { typeId, name, price, ingredients } = field().value();
					const known = new Map(this.ingredients().map((ingredient) => [ingredient.name, ingredient.id]));
					const sent = ingredients.map((ingredient) => ({
						...ingredient,
						id: ingredient.id === -1 ? (known.get(ingredient.name) ?? -1) : ingredient.id,
						unitId: ingredient.unitId ?? 0,
					}));

					if (
						await this.store.save(
							{ name, typeId, price, image: this.image(), ingredients: sent },
							this.mealId(),
						)
					) {
						field().reset(EMPTY_MEAL);
						this.image.set(null);
						this.imageUrl.set(null);
						this.saved.emit();
						this.modal().close();

						return undefined;
					}

					return serverErrors(
						withoutImage(this.store.errors()),
						{
							typeId: field.typeId,
							name: field.name,
							price: field.price,
							...ingredientFields(field, ingredients.length),
						},
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	public ngOnInit(): void {
		const meal = this.meal();

		if (meal) {
			this.mealForm().reset({
				typeId: meal.typeId,
				name: meal.name,
				price: meal.price,
				ingredients: meal.ingredients.map((ingredient) => ({
					id: ingredient.id,
					name: ingredient.name,
					amount: ingredient.amount,
					unitId: ingredient.unit.id,
				})),
			});
		}
	}

	protected uploadPhoto($event: Event): void {
		const file = $event.target instanceof HTMLInputElement ? $event.target.files?.[0] : undefined;

		this.image.set(file ?? null);

		if (file) {
			const reader = new FileReader();

			reader.onload = (): void => {
				this.imageUrl.set(typeof reader.result === 'string' ? reader.result : null);
			};
			reader.readAsDataURL(file);
		}
	}

	protected addMealIngredient(): void {
		this.mealForm
			.ingredients()
			.value.update((ingredients) => [
				...ingredients,
				{ id: -1, name: '', amount: null, unitId: this.units()[0]?.id ?? null },
			]);
	}

	protected removeIngredient(index: number): void {
		this.mealForm.ingredients().value.update((ingredients) => ingredients.filter((_row, row) => row !== index));
	}
}
