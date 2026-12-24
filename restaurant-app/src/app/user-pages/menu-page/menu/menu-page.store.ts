import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { Dish } from '../../../model/dish/dish';
import { DISH_TYPES } from '../../../model/dish/dish-types';
import { MenuService } from '../../../service/menu.service';

interface MenuPageState {
	dishes: Dish[];
}

/** The dishes of one type, the first half in the left column and the rest, one fewer when odd, in the right. */
type DishColumns = [Dish[], Dish[]];

function inTwoColumns(dishes: Dish[], typeId: number): DishColumns {
	const ofType = dishes.filter((dish) => dish.typeId === typeId);
	const inFirst = Math.ceil(ofType.length / 2);

	return [ofType.slice(0, inFirst), ofType.slice(inFirst)];
}

/** The public menu page: the restaurant's dishes, by type in two columns. */
export const MenuPageStore = signalStore(
	withState<MenuPageState>({ dishes: [] }),
	withComputed(({ dishes }) => ({
		soups: computed(() => inTwoColumns(dishes(), DISH_TYPES.soups)),
		mainDishes: computed(() => inTwoColumns(dishes(), DISH_TYPES.mainDishes)),
		fish: computed(() => inTwoColumns(dishes(), DISH_TYPES.fish)),
		salads: computed(() => inTwoColumns(dishes(), DISH_TYPES.salads)),
		desserts: computed(() => inTwoColumns(dishes(), DISH_TYPES.desserts)),
		beverages: computed(() => inTwoColumns(dishes(), DISH_TYPES.beverages)),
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
