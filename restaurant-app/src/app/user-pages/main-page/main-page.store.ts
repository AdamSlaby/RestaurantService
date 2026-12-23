import { inject } from '@angular/core';

import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { Dish } from '../../model/dish/dish';
import { MealService } from '../../service/meal.service';

interface MainPageState {
	bestDishes: Dish[];
}

/** The main page: the dishes the restaurant recommends. */
export const MainPageStore = signalStore(
	withState<MainPageState>({ bestDishes: [] }),
	withMethods((store, mealService = inject(MealService)) => ({
		load: rxMethod<void>(
			pipe(
				switchMap(() =>
					mealService.getBestMeals().pipe(
						tap((bestDishes) => patchState(store, { bestDishes })),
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
