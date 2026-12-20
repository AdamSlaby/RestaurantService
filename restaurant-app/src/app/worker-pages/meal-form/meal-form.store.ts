import { inject } from '@angular/core';

import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

import { Ingredient } from '../../model/meal/ingredient';
import { MealService } from '../../service/meal.service';
import { ErrorUtility } from '../../utility/error-utility';

/** The meal id that stands for a new meal. */
const NEW_MEAL_ID = -1;

/** What the worker filled in on the meal dialog. */
export interface MealDraft {
	name: string;
	typeId: number | null;
	price: number | null;
	image: File | null;
	ingredients: Ingredient[];
}

interface MealFormState {
	saving: boolean;
	/** The backend's messages by field, ingredients as `ingredients[<row>].<field>`. */
	errors: Map<string, string>;
	/** Shown when the meal could not be saved and the backend named no field. */
	saveError: string | null;
}

/** The backend names the ingredients' own errors `ingredient[i]`; the form shows them under `ingredients[i]`. */
function mealErrors(error: unknown): Map<string, string> {
	return new Map(
		[...ErrorUtility.fieldErrors(error)].map(([field, message]) => [
			field.replace(/^ingredient\[/, 'ingredients['),
			message,
		]),
	);
}

/** The meal dialog: saving a new meal or a changed one, with its picture and ingredients. */
export const MealFormStore = signalStore(
	withState<MealFormState>(() => ({ saving: false, errors: new Map(), saveError: null })),
	withMethods((store, mealService = inject(MealService)) => ({
		/** Adds the meal, or changes the one with `mealId`; false, with the reasons in state, when it fails. */
		save(draft: MealDraft, mealId: number): Promise<boolean> {
			const data = new FormData();

			data.set('name', draft.name);
			data.set('typeId', String(draft.typeId));
			data.set('price', String(draft.price));

			if (draft.image) {
				data.set('image', draft.image);
			}

			data.set('ingredients', JSON.stringify(draft.ingredients));
			patchState(store, { saving: true, errors: new Map<string, string>(), saveError: null });

			return firstValueFrom(
				mealId === NEW_MEAL_ID ? mealService.addMeal(data) : mealService.updateMeal(data, mealId),
			).then(
				() => {
					patchState(store, { saving: false });

					return true;
				},
				(error: unknown) => {
					const errors = mealErrors(error);

					patchState(store, {
						saving: false,
						errors,
						saveError: errors.size > 0 ? null : 'Nie udało się zapisać posiłku.',
					});

					return false;
				},
			);
		},
	})),
);
