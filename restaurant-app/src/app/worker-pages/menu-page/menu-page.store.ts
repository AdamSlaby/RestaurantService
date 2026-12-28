import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { RxMethod, rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, firstValueFrom, Observable, pipe, switchMap, tap } from 'rxjs';

import { isNarrowed } from '../../forms/filters';
import { inEachLanguage } from '../../i18n/in-each-language';
import { IngredientInfo } from '../../model/meal/ingredient-info';
import { MealFilters } from '../../model/meal/meal-filters';
import { MealInfo } from '../../model/meal/meal-info';
import { MealListView } from '../../model/meal/meal-list-view';
import { Type, TypeNames } from '../../model/meal/type';
import { Unit } from '../../model/meal/unit';
import { MenuView, MenuViewReply } from '../../model/menu-view';
import { SortEvent } from '../../model/sort-event';
import { IngredientService } from '../../service/ingredient.service';
import { MealService } from '../../service/meal.service';
import { MenuService } from '../../service/menu.service';
import { TypeService } from '../../service/type.service';
import { UnitService } from '../../service/unit.service';
import { ListState, loadedState } from '../../shared/list-state/list-state';
import { ErrorUtility } from '../../utility/error-utility';

/** The search applied with "Szukaj"; a name never typed is left out of the request. */
export type MealSearch = Pick<MealFilters, 'mealName' | 'typeId'>;

interface MenuPageState {
	filters: MealSearch;
	sort: SortEvent | null;
	/** The page shown, counted from 1 as the pagination shows it. */
	page: number;
	list: MealListView | null;
	listState: ListState;
	menus: MenuView[];
	types: Type[];
	units: Unit[];
	ingredients: IngredientInfo[];
	/** The meal the dialog edits, loaded before it opens. */
	meal: MealInfo | null;
	removing: boolean;
	removeError: string | null;
	/** The backend's messages about meal types: by field for a new one, by field and row for a renamed one. */
	typeErrors: Map<string, string>;
	/** The row of the type renamed last. */
	renamedType: number | null;
	/** Whether a new order of the types is being saved; another move waits for it. */
	_orderingTypes: boolean;
}

const CLEARED_FILTERS: MealSearch = { mealName: null, typeId: null };

/** The backend sends each menu's meals by type as an object; the page reads them as a `Map`. */
function withMealMap(menu: MenuViewReply): MenuView {
	return {
		...menu,
		mealMap: new Map(Object.entries(menu.mealMap).map(([typeId, meals]) => [Number(typeId), meals])),
	};
}

function typeErrors(error: unknown, suffix: string): Map<string, string> {
	const errors = ErrorUtility.fieldErrors(error);
	const messages = errors.size > 0 ? errors : new Map([['type', 'menuEditor.page.types.saveFailed']]);

	return new Map([...messages].map(([field, message]) => [field + suffix, message]));
}

function loadOnce<T>(fetch: () => Observable<T>, keep: (value: T) => void): RxMethod<void> {
	return rxMethod<void>(
		pipe(
			switchMap(() =>
				fetch().pipe(
					tap(keep),
					catchError(() => EMPTY),
				),
			),
		),
	);
}

/** The worker menu page: the meals list with its search, sort and page, the seasons' menus, the meal types. */
export const MenuPageStore = signalStore(
	withState<MenuPageState>(() => ({
		filters: { typeId: null },
		sort: null,
		page: 1,
		list: null,
		listState: 'loading',
		menus: [],
		types: [],
		units: [],
		ingredients: [],
		meal: null,
		removing: false,
		removeError: null,
		typeErrors: new Map(),
		renamedType: null,
		_orderingTypes: false,
	})),
	withComputed(({ filters, sort, page, menus }) => ({
		/** What the list request sends; any change loads the list again. */
		request: computed((): MealFilters => ({ ...filters(), sortEvent: sort(), pageNr: page() - 1 })),
		menuBySeason: computed(() => new Map(menus().map((menu) => [menu.season, menu]))),
	})),
	withMethods((store) => {
		const mealService = inject(MealService);
		const menuService = inject(MenuService);
		const ingredientService = inject(IngredientService);

		return {
			_loadList: rxMethod<MealFilters>(
				pipe(
					switchMap((request) =>
						mealService.getMeals(request).pipe(
							tap((list) =>
								patchState(store, {
									listState: loadedState(
										list.totalElements,
										isNarrowed({ mealName: request.mealName, typeId: request.typeId }),
									),
									list,
								}),
							),
							catchError(() => {
								patchState(store, { listState: 'failed' });

								return EMPTY;
							}),
						),
					),
				),
			),
			loadMenus: loadOnce(
				() => menuService.getAllMenus(),
				(menus) => patchState(store, { menus: menus.map(withMealMap) }),
			),
			_loadIngredients: loadOnce(
				() => ingredientService.getAllIngredients(),
				(ingredients) => patchState(store, { ingredients }),
			),
		};
	}),
	withMethods((store, typeService = inject(TypeService), unitService = inject(UnitService)) => ({
		_loadTypes: loadOnce(
			() => typeService.getAllTypes(),
			(types) => patchState(store, { types }),
		),
		_loadUnits: loadOnce(
			() => unitService.getAllUnits(),
			(units) => patchState(store, { units }),
		),
		/** Applies a search; the list starts again at the first page, in the same sort. */
		search(filters: MealSearch): void {
			patchState(store, { filters, page: 1 });
		},
		reset(): void {
			patchState(store, { filters: CLEARED_FILTERS, sort: null, page: 1 });
		},
		sortBy(sort: SortEvent): void {
			patchState(store, { sort });
		},
		goToPage(page: number): void {
			patchState(store, { page });
		},
		/** After a meal was saved: its ingredients may be new, and the list shows it, a new meal on the first page. */
		reloadAfterSave(isNew: boolean): void {
			store._loadIngredients();

			if (isNew && store.page() !== 1) {
				patchState(store, { page: 1 });
			} else {
				store._loadList(store.request());
			}
		},
	})),
	withMethods((store, mealService = inject(MealService)) => ({
		newMeal(): void {
			patchState(store, { meal: null });
		},
		/** Drops the meal from the type in the menu shown, once the backend has taken it off. */
		takeOffMenu(menuId: number, typeId: number, mealId: number): void {
			patchState(store, {
				menus: store.menus().map((menu) => {
					if (menu.id !== menuId) {
						return menu;
					}

					const mealMap = new Map(menu.mealMap);

					mealMap.set(
						typeId,
						(mealMap.get(typeId) ?? []).filter((meal) => meal.id !== mealId),
					);

					return { ...menu, mealMap };
				}),
			});
		},
		/** Loads the meal for the dialog; false when it cannot be loaded, so the dialog stays closed. */
		openMeal(mealId: number): Promise<boolean> {
			return firstValueFrom(mealService.getMealInfo(mealId)).then(
				(meal) => {
					patchState(store, { meal });

					return true;
				},
				() => false,
			);
		},
		clearRemoveError(): void {
			patchState(store, { removeError: null });
		},
		/** Removes the meal and loads the list again; false, with the reason in `removeError`, when it fails. */
		remove(mealId: number): Promise<boolean> {
			patchState(store, { removing: true });

			return firstValueFrom(
				mealService.deleteMeal(mealId).pipe(finalize(() => patchState(store, { removing: false }))),
			).then(
				() => {
					store._loadList(store.request());

					return true;
				},
				(error: unknown) => {
					patchState(store, { removeError: ErrorUtility.reason(error, 'menuEditor.page.removeFailed') });

					return false;
				},
			);
		},
	})),
	withMethods((store, typeService = inject(TypeService)) => ({
		addType(names: TypeNames): Promise<boolean> {
			patchState(store, { typeErrors: new Map<string, string>() });

			return firstValueFrom(typeService.addType(names)).then(
				(type) => {
					patchState(store, { types: [...store.types(), type] });

					return true;
				},
				(error: unknown) => {
					patchState(store, { typeErrors: typeErrors(error, '') });

					return false;
				},
			);
		},
		/** Renames the type in row `row`; false, with the reason under that row, when it fails. */
		renameType(typeId: number, names: TypeNames, row: number): Promise<boolean> {
			patchState(store, { typeErrors: new Map<string, string>(), renamedType: null });

			return firstValueFrom(typeService.updateType(names, typeId)).then(
				(renamed) => {
					patchState(store, {
						types: store.types().map((stored) => (stored.id === typeId ? renamed : stored)),
						renamedType: row,
					});

					return true;
				},
				(error: unknown) => {
					patchState(store, { typeErrors: typeErrors(error, row.toString()) });

					return false;
				},
			);
		},
	})),
	withMethods((store, typeService = inject(TypeService)) => ({
		/** Gives the type in row `row` a new picture; false, with the reason under that row, when it fails. */
		changeTypeImage(typeId: number, image: File, row: number): Promise<boolean> {
			patchState(store, { typeErrors: new Map<string, string>() });

			return firstValueFrom(typeService.updateImage(image, typeId)).then(
				(changed) => {
					patchState(store, {
						types: store.types().map((stored) => (stored.id === typeId ? changed : stored)),
					});

					return true;
				},
				(error: unknown) => {
					patchState(store, { typeErrors: typeErrors(error, row.toString()) });

					return false;
				},
			);
		},
		/** Moves the type in row `row` one row up or down; false, with the reason under that row, when it fails. */
		moveType(row: number, change: -1 | 1): Promise<boolean> {
			if (store._orderingTypes()) {
				return Promise.resolve(false);
			}

			const ids = store.types().map(({ id }) => id);

			ids.splice(row + change, 0, ...ids.splice(row, 1));
			patchState(store, { typeErrors: new Map<string, string>(), renamedType: null, _orderingTypes: true });

			return firstValueFrom(typeService.orderTypes(ids)).then(
				(types) => {
					patchState(store, { types, _orderingTypes: false });

					return true;
				},
				(error: unknown) => {
					patchState(store, { typeErrors: typeErrors(error, row.toString()), _orderingTypes: false });

					return false;
				},
			);
		},
	})),
	withHooks({
		onInit(store): void {
			store._loadIngredients();
			store._loadList(inEachLanguage(store.request));
			store.loadMenus();
			store._loadTypes(inEachLanguage(() => undefined));
			store._loadUnits(inEachLanguage(() => undefined));
		},
	}),
);
