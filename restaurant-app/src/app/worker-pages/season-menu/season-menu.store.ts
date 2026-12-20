import { inject } from '@angular/core';

import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

import { MenuService } from '../../service/menu.service';
import { ErrorUtility } from '../../utility/error-utility';

interface SeasonMenuState {
	/** The backend's reason, by meal type, for the last change of that type's meals it refused. */
	errors: Map<string, string>;
}

/** One season's menu: adding a meal to a type and taking one off, with the backend's reasons by type. */
export const SeasonMenuStore = signalStore(
	withState<SeasonMenuState>(() => ({ errors: new Map() })),
	withMethods((store, menuService = inject(MenuService)) => {
		const withError = (type: string, message: string | null): void => {
			const errors = new Map(store.errors());

			if (message === null) {
				errors.delete(type);
			} else {
				errors.set(type, message);
			}

			patchState(store, { errors });
		};
		const refused =
			(type: string, fallback: string) =>
			(error: unknown): boolean => {
				if (ErrorUtility.isRejection(error)) {
					withError(type, ErrorUtility.reason(error, fallback));
				}

				return false;
			};

		return {
			/** Adds the meal, by name or id, to the type; false, with the reason under the type, when it fails. */
			add(menuId: number, type: string, meal: string): Promise<boolean> {
				withError(type, null);

				return firstValueFrom(menuService.addMealToMenu({ meal, menuId })).then(
					() => true,
					refused(type, 'Nie udało się dodać posiłku do menu.'),
				);
			},
			/** Takes the meal off the menu; false, with the reason under the type, when it fails. */
			remove(menuId: number, type: string, mealId: number): Promise<boolean> {
				withError(type, null);

				return firstValueFrom(menuService.removeMealFromMenu(menuId, mealId)).then(
					() => true,
					refused(type, 'Nie udało się usunąć posiłku z menu.'),
				);
			},
		};
	}),
);
