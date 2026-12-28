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

import { isNarrowed } from '../../forms/filters';
import { OrderType } from '../../model/order-type';
import { OrderFilters } from '../../model/order/order-filters';
import { OrderListView } from '../../model/order/order-list-view';
import { SortEvent } from '../../model/sort-event';
import { OrderService } from '../../service/order.service';
import { ListState, loadedState } from '../../shared/list-state/list-state';
import { SessionStore } from '../../store/session.store';

/** The search applied with "Szukaj"; a field never filled in is left out of the request. */
export type OrderSearch = Pick<OrderFilters, 'orderId' | 'type' | 'orderDate' | 'isCompleted'>;

interface OrderPageState {
	filters: OrderSearch;
	sort: SortEvent | null;
	list: OrderListView | null;
	listState: ListState;
}

function withMoments(list: OrderListView): OrderListView {
	return {
		...list,
		orders: list.orders.map((order) => ({ ...order, orderDate: Temporal.Instant.from(order.orderDate) })),
	};
}

/** The worker orders page: the applied search, sort and page, and the orders they load. */
export const OrderPageStore = signalStore(
	withState<OrderPageState>({
		filters: { type: OrderType.ONLINE, isCompleted: null },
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
		request: computed((): OrderFilters | null => {
			const restaurant = session.workerRestaurant();

			return restaurant === null
				? null
				: { restaurantId: restaurant.id, ...filters(), sortEvent: sort(), pageNr: page() - 1 };
		}),
		/** New orders need a restaurant; an admin seeing all restaurants chooses one first. */
		restaurantChosen: computed(() => session.chosenRestaurant() !== null),
	})),
	withMethods((store, orderService = inject(OrderService)) => ({
		_load: rxMethod<OrderFilters | null>(
			pipe(
				filter((request) => request !== null),
				switchMap((request) =>
					orderService.getOrderList(request).pipe(
						tap((list) =>
							patchState(store, {
								listState: loadedState(
									list.totalElements,
									isNarrowed({
										orderId: request.orderId,
										orderDate: request.orderDate,
										isCompleted: request.isCompleted,
									}),
								),
								list: withMoments(list),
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
		search(filters: OrderSearch): void {
			patchState(store, { filters, page: 1 });
		},
		/** Clears the search but the order type, which Reset keeps. */
		reset(type: OrderType): void {
			patchState(store, {
				filters: { orderId: null, type, orderDate: null, isCompleted: null },
				sort: null,
				page: 1,
			});
		},
		sortBy(sort: SortEvent): void {
			patchState(store, { sort });
		},
		goToPage(page: number): void {
			patchState(store, { page });
		},
	})),
	withMethods((store) => ({
		/** Loads the list again after a save: the first page, where the newest orders are, for a new one, else the shown page. */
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
