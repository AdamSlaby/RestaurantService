import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, finalize, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { isNarrowed } from '../../forms/filters';
import { NewsFilters } from '../../model/news/news-filters';
import { NewsListView } from '../../model/news/news-list-view';
import { SortEvent } from '../../model/sort-event';
import { NewsService } from '../../service/news.service';
import { ListState, loadedState } from '../../shared/list-state/list-state';
import { ErrorUtility } from '../../utility/error-utility';

/** The search the worker applied with "Szukaj"; a field never filled in is left out of the request. */
export interface NewsSearch {
	newsId?: string | null;
	employeeId?: string | null;
	title?: string | null;
	date?: Temporal.PlainDate | null;
}

interface NewsPageState {
	filters: NewsSearch;
	sort: SortEvent | null;
	/** The page shown, counted from 1 as the pagination shows it. */
	page: number;
	list: NewsListView | null;
	listState: ListState;
	removing: boolean;
	removeError: string | null;
}

/** What Reset applies: every filter sent as empty. */
const CLEARED_FILTERS: NewsSearch = { newsId: null, employeeId: null, title: null, date: null };

function withDates(list: NewsListView): NewsListView {
	return { ...list, news: list.news.map((news) => ({ ...news, date: Temporal.PlainDate.from(news.date) })) };
}

/** The worker news page: the applied search, sort and page, the news list they load, and removing a news item. */
export const NewsPageStore = signalStore(
	withState<NewsPageState>({
		filters: {},
		sort: null,
		page: 1,
		list: null,
		listState: 'loading',
		removing: false,
		removeError: null,
	}),
	withComputed(({ filters, sort, page }) => ({
		/** What the list request sends; any change loads the list again. */
		request: computed<NewsFilters>(() => ({ ...filters(), sortEvent: sort(), pageNr: page() - 1 })),
	})),
	withMethods((store, newsService = inject(NewsService)) => ({
		_load: rxMethod<NewsFilters>(
			pipe(
				switchMap((request) =>
					newsService.getNewsList(request).pipe(
						tap((list) =>
							patchState(store, {
								listState: loadedState(
									list.totalElements,
									isNarrowed({
										newsId: request.newsId,
										employeeId: request.employeeId,
										title: request.title,
										date: request.date,
									}),
								),
								list: withDates(list),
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
	})),
	withMethods((store, newsService = inject(NewsService)) => ({
		/** Applies a search; the list starts again at the first page, in the same sort. */
		search(filters: NewsSearch): void {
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
		/** Loads the list again after a save: the first page, where the newest news are, for a new one, else the shown page. */
		reloadAfterSave(isNew: boolean): void {
			if (isNew && store.page() !== 1) {
				patchState(store, { page: 1 });
			} else {
				store._load(store.request());
			}
		},
		clearRemoveError(): void {
			patchState(store, { removeError: null });
		},
		/** Removes the news item and loads the list again; false, with the reason in `removeError`, when it fails. */
		remove(newsId: number): Promise<boolean> {
			patchState(store, { removing: true });

			return firstValueFrom(
				newsService.deleteNews(newsId).pipe(finalize(() => patchState(store, { removing: false }))),
			).then(
				() => {
					store._load(store.request());

					return true;
				},
				(error: unknown) => {
					patchState(store, {
						removeError: ErrorUtility.reason(error, 'newsEditor.page.removeFailed'),
					});

					return false;
				},
			);
		},
	})),
	withHooks({
		onInit(store): void {
			store._load(store.request);
		},
	}),
);
