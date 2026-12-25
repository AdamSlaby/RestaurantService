import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { Dish } from '../../../model/dish/dish';
import { DishSection, dishSections } from '../../../model/dish/dish-section';
import { MenuService } from '../../../service/menu.service';
import { withDishTypes } from '../../../store/dish-types.feature';

interface MenuPageState {
	dishes: Dish[];
}

/** The dishes of one type, the first half in the left column and the rest, one fewer when odd, in the right. */
type DishColumns = [Dish[], Dish[]];

interface MenuSection extends DishSection {
	columns: DishColumns;
}

function inTwoColumns(dishes: Dish[], typeId: number): DishColumns {
	const ofType = dishes.filter((dish) => dish.typeId === typeId);
	const inFirst = Math.ceil(ofType.length / 2);

	return [ofType.slice(0, inFirst), ofType.slice(inFirst)];
}

/** The public menu page: the restaurant's dishes, by type in two columns. */
export const MenuPageStore = signalStore(
	withState<MenuPageState>({ dishes: [] }),
	withDishTypes,
	withComputed(({ dishes, types }) => ({
		sections: computed((): MenuSection[] =>
			dishSections(types(), dishes()).map((section) => ({
				...section,
				columns: inTwoColumns(dishes(), section.typeId),
			})),
		),
	})),
	withMethods((store, menuService = inject(MenuService)) => ({
		load: rxMethod<void>(
			pipe(
				switchMap(() =>
					menuService.getDishesFromMenu().pipe(
						tap((dishes) => patchState(store, { dishes })),
						catchError(() => EMPTY),
					),
				),
			),
		),
	})),
	withHooks({
		onInit(store): void {
			store.load();
		},
	}),
);
