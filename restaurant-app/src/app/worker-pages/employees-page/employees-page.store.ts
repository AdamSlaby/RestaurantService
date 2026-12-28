import { computed, inject, linkedSignal } from '@angular/core';

import {
	patchState,
	signalStore,
	withComputed,
	withHooks,
	withLinkedState,
	withMethods,
	withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, finalize, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { isNarrowed } from '../../forms/filters';
import { inEachLanguage } from '../../i18n/in-each-language';
import { EmployeeFilters } from '../../model/employee/employee-filters';
import { EmployeeListView } from '../../model/employee/employee-list-view';
import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { SortEvent } from '../../model/sort-event';
import { WorkstationListView } from '../../model/workstation/workstation-list-view';
import { EmployeeService } from '../../service/employee.service';
import { RestaurantService } from '../../service/restaurant.service';
import { ListState, loadedState } from '../../shared/list-state/list-state';
import { SessionStore } from '../../store/session.store';
import { ErrorUtility } from '../../utility/error-utility';

/** The search the manager applied with "Szukaj"; a field never filled in is left out of the request. */
export interface EmployeeSearch {
	employeeId?: string | null;
	surname?: string | null;
	workstationId: number | null;
	active: boolean | null;
}

interface EmployeesPageState {
	filters: EmployeeSearch;
	sort: SortEvent | null;
	list: EmployeeListView | null;
	listState: ListState;
	_allRestaurants: RestaurantShortInfo[];
	workstations: WorkstationListView[];
	dismissing: boolean;
	dismissError: string | null;
}

/** What the page opens with, and what Reset goes back to: the active employees of every workstation. */
const OPENING_FILTERS: EmployeeSearch = { workstationId: null, active: true };
const CLEARED_FILTERS: EmployeeSearch = { employeeId: null, surname: null, workstationId: null, active: true };

/** The active employees are what the page is about, so only the other statuses count as a filter. */
function narrowed({ employeeId, surname, workstationId, active }: EmployeeFilters): boolean {
	return isNarrowed({ employeeId, surname, workstationId }) || active === false;
}

/** The worker employees page: the applied search, sort and page, the employees they load, and dismissing one. */
export const EmployeesPageStore = signalStore(
	withState<EmployeesPageState>({
		filters: OPENING_FILTERS,
		sort: null,
		list: null,
		listState: 'loading',
		_allRestaurants: [],
		workstations: [],
		dismissing: false,
		dismissError: null,
	}),
	withLinkedState(() => ({
		/** The page shown, counted from 1 as the pagination shows it; the first page again when another restaurant is chosen. */
		page: linkedSignal({ source: inject(SessionStore).chosenRestaurant, computation: () => 1 }),
	})),
	withComputed(({ filters, sort, page, workstations, _allRestaurants }, session = inject(SessionStore)) => ({
		/** What the list request sends; any change loads the list again. Null once the session ends. */
		request: computed((): EmployeeFilters | null => {
			const restaurant = session.workerRestaurant();

			return restaurant === null
				? null
				: { restaurantId: restaurant.id, ...filters(), sortEvent: sort(), pageNr: page() - 1 };
		}),
		/** Where an employee can work: any restaurant for an admin, only their own for a manager. */
		restaurants: computed(() =>
			session.role() === 'admin'
				? _allRestaurants()
				: _allRestaurants().filter(
						({ restaurantId }) => restaurantId.toString() === session.chosenRestaurant(),
					),
		),
		workstationNames: computed(
			() => new Map(workstations().map((workstation) => [workstation.id, workstation.name])),
		),
	})),
	withMethods((store) => {
		const employeeService = inject(EmployeeService);
		const restaurantService = inject(RestaurantService);

		return {
			_load: rxMethod<EmployeeFilters | null>(
				pipe(
					filter((request) => request !== null),
					switchMap((request) =>
						employeeService.getEmployees(request).pipe(
							tap((list) =>
								patchState(store, {
									listState: loadedState(list.totalElements, narrowed(request)),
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
			_loadRestaurants: rxMethod<void>(
				pipe(
					switchMap(() =>
						restaurantService.getAllRestaurants().pipe(
							tap((restaurants) => patchState(store, { _allRestaurants: restaurants })),
							catchError(() => EMPTY),
						),
					),
				),
			),
			_loadWorkstations: rxMethod<void>(
				pipe(
					switchMap(() =>
						employeeService.getWorkstations().pipe(
							tap((workstations) => patchState(store, { workstations })),
							catchError(() => EMPTY),
						),
					),
				),
			),
		};
	}),
	withMethods((store, employeeService = inject(EmployeeService)) => ({
		/** Applies a search; the list starts again at the first page, in the same sort. */
		search(filters: EmployeeSearch): void {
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
		/** Loads the list again after a save: the first page, where the newest employees are, for a new one, else the shown page. */
		reloadAfterSave(isNew: boolean): void {
			if (isNew && store.page() !== 1) {
				patchState(store, { page: 1 });
			} else {
				store._load(store.request());
			}
		},
		clearDismissError(): void {
			patchState(store, { dismissError: null });
		},
		/** Dismisses the employee and loads the first page again; false, with the reason in `dismissError`, when it fails. */
		dismiss(employeeId: number): Promise<boolean> {
			patchState(store, { dismissing: true });

			return firstValueFrom(
				employeeService
					.dismissEmployee(employeeId)
					.pipe(finalize(() => patchState(store, { dismissing: false }))),
			).then(
				() => {
					if (store.page() === 1) {
						store._load(store.request());
					} else {
						patchState(store, { page: 1 });
					}

					return true;
				},
				(error: unknown) => {
					patchState(store, {
						dismissError: ErrorUtility.reason(error, 'employees.page.dismissFailed'),
					});

					return false;
				},
			);
		},
	})),
	withHooks({
		onInit(store): void {
			store._loadRestaurants();
			store._loadWorkstations(inEachLanguage(() => undefined));
			store._load(inEachLanguage(store.request));
		},
	}),
);
