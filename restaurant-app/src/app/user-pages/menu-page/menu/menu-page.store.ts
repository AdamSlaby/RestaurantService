import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { Dish } from '../../../model/dish/dish';
import { MenuService } from '../../../service/menu.service';

interface MenuPageState {
	dishes: Dish[];
}

/** The dishes of one type, the first half in the left column and the rest, one fewer when odd, in the right. */
type DishColumns = [Dish[], Dish[]];

function inTwoColumns(dishes: Dish[], type: string): DishColumns {
	const ofType = dishes.filter((dish) => dish.type === type);
	const inFirst = Math.ceil(ofType.length / 2);

	return [ofType.slice(0, inFirst), ofType.slice(inFirst)];
}

/** The public menu page: the restaurant's dishes, by type in two columns. */
export const MenuPageStore = signalStore(
	withState<MenuPageState>({ dishes: [] }),
	withComputed(({ dishes }) => ({
		soups: computed(() => inTwoColumns(dishes(), 'Zupy')),
		mainDishes: computed(() => inTwoColumns(dishes(), 'Dania główne')),
		fish: computed(() => inTwoColumns(dishes(), 'Ryby')),
		salads: computed(() => inTwoColumns(dishes(), 'Sałatki')),
		desserts: computed(() => inTwoColumns(dishes(), 'Desery')),
		beverages: computed(() => inTwoColumns(dishes(), 'Napoje')),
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
