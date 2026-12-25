import { inject } from '@angular/core';

import { patchState, signalStoreFeature, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { inEachLanguage } from '../i18n/in-each-language';
import { Type } from '../model/meal/type';
import { TypeService } from '../service/type.service';

/** Gives a store the meal types, loaded with it and again in each language. */
export const withDishTypes = signalStoreFeature(
	withState<{ types: Type[] }>({ types: [] }),
	withMethods((store, typeService = inject(TypeService)) => ({
		_loadTypes: rxMethod<void>(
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
	withHooks({
		onInit(store): void {
			store._loadTypes(inEachLanguage(() => undefined));
		},
	}),
);
