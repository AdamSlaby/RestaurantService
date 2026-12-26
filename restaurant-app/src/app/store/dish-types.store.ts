import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { DishSection } from '../model/dish/dish-section';
import { Type } from '../model/meal/type';
import { TypeService } from '../service/type.service';

interface DishTypesState {
	types: Type[];
}

/** The meal types the public pages show, in the restaurant's order; the header on each of them loads the types. */
export const DishTypesStore = signalStore(
	{ providedIn: 'root' },
	withState<DishTypesState>({ types: [] }),
	withComputed(({ types }) => ({
		sections: computed((): DishSection[] =>
			types()
				.filter(({ onMenu }) => onMenu)
				.map(({ id, name, imageUrl }) => ({ typeId: id, anchor: `type-${id}`, image: imageUrl, name })),
		),
	})),
	withMethods((store, typeService = inject(TypeService)) => ({
		load: rxMethod<void>(
			pipe(
				switchMap(() =>
					typeService.getAllTypes().pipe(
						tap((types) => patchState(store, { types })),
						catchError(() => EMPTY),
					),
				),
			),
		),
	})),
);
