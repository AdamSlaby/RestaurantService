import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { RxMethod, rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, firstValueFrom, Observable, pipe, switchMap, tap } from 'rxjs';

import { inEachLanguage } from '../../i18n/in-each-language';
import { Unit } from '../../model/meal/unit';
import { SupplyChange } from '../../model/supply/supply-info';
import { IngredientService } from '../../service/ingredient.service';
import { SupplyService } from '../../service/supply.service';
import { UnitService } from '../../service/unit.service';
import { ListState, loadedState } from '../../shared/list-state/list-state';
import { SessionStore } from '../../store/session.store';
import { ErrorUtility } from '../../utility/error-utility';

/** What the worker filled in on the new ingredient dialog. */
export interface SupplyDraft {
	ingredientName: string;
	quantity: number | null;
	unitId: number | null;
}

interface SupplyPageState {
	/** The chosen restaurant's stock; null until it is loaded. */
	supplies: SupplyChange[] | null;
	/** The ingredients' names by id; null until they are loaded. */
	names: Map<number, string> | null;
	/** Whether the stock or the names could not be loaded. */
	_loadFailed: boolean;
	units: Unit[];
	nameFilter: string;
	/** The ingredient whose row was saved last, until a row changes again. */
	savedSupplyId: number | null;
	/** The name of the ingredient whose row was saved last, for the status line; empty until one is saved. */
	savedName: string;
	saving: boolean;
	/** The backend's messages for the new ingredient dialog, by field. */
	errors: Map<string, string>;
	/** Why the backend refused the last row saved, by the row's fields; null when no row was refused. */
	rowRefusal: RowRefusal | null;
	saveError: string | null;
}

/** The backend's messages for a row it refused to save. */
interface RowRefusal {
	ingredientId: number;
	quantity: string | null;
	unitId: string | null;
}

/** Loads something the page needs once a single restaurant is chosen, again for each restaurant chosen. */
function loadForRestaurant<T>(
	fetch: (restaurantId: string) => Observable<T>,
	keep: (value: T) => void,
	fail: () => void = (): void => undefined,
): RxMethod<string | null> {
	return rxMethod<string | null>(
		pipe(
			filter((restaurantId) => restaurantId !== null),
			switchMap((restaurantId) =>
				fetch(restaurantId).pipe(
					tap(keep),
					catchError(() => {
						fail();

						return EMPTY;
					}),
				),
			),
		),
	);
}

/** The supply page: the chosen restaurant's stock, its name filter, saving a row and adding an ingredient. */
export const SupplyPageStore = signalStore(
	withState<SupplyPageState>(() => ({
		supplies: null,
		names: null,
		_loadFailed: false,
		units: [],
		nameFilter: '',
		savedSupplyId: null,
		savedName: '',
		saving: false,
		errors: new Map(),
		rowRefusal: null,
		saveError: null,
	})),
	withComputed(({ supplies, names, nameFilter }, session = inject(SessionStore)) => ({
		/** The restaurant whose stock is shown; null while no single restaurant is chosen. */
		request: computed(() => session.workerRestaurant()?.id ?? null),
		restaurantChosen: computed(() => session.chosenRestaurant() !== null),
		/** The rows shown: the stock with its names, once they are loaded, whose name contains the typed text. */
		shown: computed((): SupplyChange[] => {
			const byId = names();
			const typed = nameFilter().toLowerCase();

			return byId === null
				? []
				: (supplies() ?? [])
						.map((supply) => ({ ...supply, ingredientName: byId.get(supply.ingredientId) }))
						.filter((supply) => (supply.ingredientName ?? '').toLocaleLowerCase().includes(typed));
		}),
	})),
	withComputed(({ supplies, names, shown, _loadFailed }) => ({
		listState: computed((): ListState => {
			const loaded = supplies();

			if (_loadFailed()) {
				return 'failed';
			}

			return loaded === null || names() === null ? 'loading' : loadedState(shown().length, loaded.length > 0);
		}),
	})),
	withMethods((store, supplyService = inject(SupplyService)) => {
		const ingredientService = inject(IngredientService);
		const unitService = inject(UnitService);

		return {
			_loadSupplies: loadForRestaurant(
				(restaurantId) => {
					patchState(store, { _loadFailed: false });

					return supplyService.getAllSupplies(restaurantId);
				},
				(supplies) => patchState(store, { supplies }),
				() => patchState(store, { _loadFailed: true }),
			),
			_loadNames: loadForRestaurant(
				() => ingredientService.getAllIngredientsMap(),
				(names) =>
					patchState(store, {
						names: new Map(
							Object.entries(names).map(([ingredientId, name]) => [Number(ingredientId), name]),
						),
					}),
				() => patchState(store, { _loadFailed: true }),
			),
			_loadUnits: loadForRestaurant(
				() => unitService.getAllInvoiceUnits(),
				(units) => patchState(store, { units }),
			),
			filterByName(nameFilter: string): void {
				patchState(store, { nameFilter, savedSupplyId: null, savedName: '' });
			},
			clearSaveMark(): void {
				patchState(store, { savedSupplyId: null, savedName: '' });
			},
			/** Empties the dialog's messages and the refused row's before the new ingredient dialog opens. */
			startNew(): void {
				patchState(store, { errors: new Map<string, string>(), rowRefusal: null, saveError: null });
			},
		};
	}),
	withMethods((store, supplyService = inject(SupplyService)) => ({
		/** Saves a row's quantity and unit; false, with the reasons under the row, when it fails. */
		save(row: SupplyChange): Promise<boolean> {
			patchState(store, {
				savedSupplyId: null,
				savedName: '',
				errors: new Map<string, string>(),
				rowRefusal: null,
			});

			return firstValueFrom(supplyService.updateSupply(row)).then(
				() => {
					patchState(store, {
						supplies: (store.supplies() ?? []).map((supply) =>
							supply.ingredientId === row.ingredientId
								? { ...supply, quantity: row.quantity, unitId: row.unitId }
								: supply,
						),
						savedSupplyId: row.ingredientId,
						savedName: row.ingredientName ?? '',
					});

					return true;
				},
				(error: unknown) => {
					const messages = ErrorUtility.fieldErrors(error);

					patchState(store, {
						rowRefusal: {
							ingredientId: row.ingredientId,
							quantity: messages.get('quantity') ?? null,
							unitId: messages.get('unitId') ?? null,
						},
					});

					return false;
				},
			);
		},
	})),
	withMethods((store, supplyService = inject(SupplyService), session = inject(SessionStore)) => ({
		/** Adds a new ingredient to the stock; false, with the reasons in the dialog, when it fails. */
		add(draft: SupplyDraft): Promise<boolean> {
			patchState(store, { saving: true, errors: new Map<string, string>(), rowRefusal: null, saveError: null });

			return firstValueFrom(
				supplyService.addSupply({
					restaurantId: session.chosenRestaurant(),
					ingredientName: draft.ingredientName,
					quantity: draft.quantity ?? 0,
					unitId: draft.unitId ?? 0,
				}),
			).then(
				(supply) => {
					patchState(store, {
						saving: false,
						supplies: [...(store.supplies() ?? []), supply],
						names: new Map(store.names()).set(supply.ingredientId, draft.ingredientName),
						savedSupplyId: null,
						savedName: '',
					});

					return true;
				},
				(error: unknown) => {
					const errors = ErrorUtility.fieldErrors(error);

					patchState(store, {
						saving: false,
						errors,
						saveError: errors.size > 0 ? null : 'supply.page.form.saveFailed',
					});

					return false;
				},
			);
		},
	})),
	withHooks({
		onInit(store): void {
			store._loadSupplies(store.request);
			store._loadNames(store.request);
			store._loadUnits(inEachLanguage(store.request));
		},
	}),
);
