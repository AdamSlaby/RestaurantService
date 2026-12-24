import { inject } from '@angular/core';

import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

import { MenuService } from '../../service/menu.service';
import { ErrorUtility } from '../../utility/error-utility';

interface SeasonMenuState {
	/** The backend's reason, by meal type id, for the last change of that type's meals it refused. */
	errors: Map<number, string>;
}

/** One season's menu: adding a meal to a type and taking one off, with the backend's reasons by type. */
export const SeasonMenuStore = signalStore(
	withState<SeasonMenuState>(() => ({ errors: new Map() })),
	withMethods((store, menuService = inject(MenuService)) => {
		const withError = (typeId: number, message: string | null): void => {
			const errors = new Map(store.errors());

			if (message === null) {
				errors.delete(typeId);
			} else {
				errors.set(typeId, message);
			}

			patchState(store, { errors });
		};
		const refused =
			(typeId: number, fallback: string) =>
			(error: unknown): boolean => {
				if (ErrorUtility.isRejection(error)) {
					withError(typeId, ErrorUtility.reason(error, fallback));
				}

				return false;
			};

		return {
			/** Adds the meal, by name or id, to the type; false, with the reason under the type, when it fails. */
			add(menuId: number, typeId: number, meal: string): Promise<boolean> {
				withError(typeId, null);

				return firstValueFrom(menuService.addMealToMenu({ meal, menuId })).then(
					() => true,
					refused(typeId, 'menuEditor.seasonMenu.addFailed'),
				);
			},
			/** Takes the meal off the menu; false, with the reason under the type, when it fails. */
			remove(menuId: number, typeId: number, mealId: number): Promise<boolean> {
				withError(typeId, null);

				return firstValueFrom(menuService.removeMealFromMenu(menuId, mealId)).then(
					() => true,
					refused(typeId, 'menuEditor.seasonMenu.removeFailed'),
				);
			},
		};
	}),
);
