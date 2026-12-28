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
import { catchError, EMPTY, filter, pipe, switchMap, tap } from 'rxjs';

import { isNarrowed } from '../../../forms/filters';
import { InvoiceFilters } from '../../../model/invoice/invoice-filters';
import { InvoiceListView } from '../../../model/invoice/invoice-list-view';
import { SortEvent } from '../../../model/sort-event';
import { InvoiceService } from '../../../service/invoice.service';
import { ListState, loadedState } from '../../../shared/list-state/list-state';
import { SessionStore } from '../../../store/session.store';

/** The search applied with "Szukaj"; a day never picked is left out of the request. */
export type InvoiceSearch = Pick<InvoiceFilters, 'nr' | 'date' | 'sellerName'>;

interface InvoicesState {
	filters: InvoiceSearch;
	sort: SortEvent | null;
	list: InvoiceListView | null;
	listState: ListState;
}

/** The worker invoices page: the applied search, sort and page, and the invoices they load. */
export const InvoicesStore = signalStore(
	withState<InvoicesState>({
		filters: { nr: '', sellerName: '' },
		sort: null,
		list: null,
		listState: 'loading',
	}),
	withLinkedState(() => ({
		/** The page shown, counted from 1 as the pagination shows it; the first page again when another restaurant is chosen. */
		page: linkedSignal({ source: inject(SessionStore).chosenRestaurant, computation: () => 1 }),
	})),
	withComputed(({ filters, sort, page }, session = inject(SessionStore)) => ({
		/** What the list request sends; any change loads the list again. Null once the session ends. */
		request: computed((): InvoiceFilters | null => {
			const restaurant = session.workerRestaurant();

			return restaurant === null
				? null
				: { restaurantId: restaurant.id, ...filters(), sortEvent: sort(), pageNr: page() - 1 };
		}),
		/** New invoices need a restaurant; an admin seeing all restaurants chooses one first. */
		restaurantChosen: computed(() => session.chosenRestaurant() !== null),
	})),
	withMethods((store, invoiceService = inject(InvoiceService)) => ({
		_load: rxMethod<InvoiceFilters | null>(
			pipe(
				filter((request) => request !== null),
				switchMap((request) =>
					invoiceService.getInvoiceList(request).pipe(
						tap((list) =>
							patchState(store, {
								listState: loadedState(
									list.totalElements,
									isNarrowed({ nr: request.nr, date: request.date, sellerName: request.sellerName }),
								),
								list: {
									...list,
									invoices: list.invoices.map((invoice) => ({
										...invoice,
										date: Temporal.PlainDate.from(invoice.date),
									})),
								},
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
		/** Applies a search; the list starts again at the first page, in the same sort. */
		search(filters: InvoiceSearch): void {
			patchState(store, { filters, page: 1 });
		},
		reset(): void {
			patchState(store, { filters: { nr: '', date: null, sellerName: '' }, sort: null, page: 1 });
		},
		sortBy(sort: SortEvent): void {
			patchState(store, { sort });
		},
		goToPage(page: number): void {
			patchState(store, { page });
		},
	})),
	withMethods((store) => ({
		/** Loads the list again after a save: the first page, where the newest invoices are, for a new one, else the shown page. */
		reloadAfterSave(isNew: boolean): void {
			if (isNew && store.page() !== 1) {
				patchState(store, { page: 1 });
			} else {
				store._load(store.request());
			}
		},
	})),
	withHooks({
		onInit(store): void {
			store._load(store.request);
		},
	}),
);
