import { inject } from '@angular/core';

import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, concatMap, EMPTY, pipe, tap } from 'rxjs';

import { NewsInfo } from '../../../model/news/news-info';
import { NewsService } from '../../../service/news.service';

const NEWS_PAGE_SIZE = 5;

interface NewsFeedState {
	/** Every page loaded so far, in page order; null until the first answer. */
	feed: NewsInfo[] | null;
	/** The page "Wczytaj więcej" asks for next, counted from 0. */
	nextPage: number;
	/** The last answer was shorter than a page, so there is nothing more to load. */
	lastPage: boolean;
}

function withDates(news: NewsInfo[]): NewsInfo[] {
	return news.map((item) => ({ ...item, date: new Date(item.date) }));
}

/** The public news list: pages of news added one below the other. */
export const NewsFeedStore = signalStore(
	withState<NewsFeedState>({ feed: null, nextPage: 0, lastPage: false }),
	withMethods((store, newsService = inject(NewsService)) => {
		const loadPage = rxMethod<number>(
			pipe(
				concatMap((page) =>
					newsService.getNewsClientList(page).pipe(
						tap((news) =>
							patchState(store, {
								feed: [...(store.feed() ?? []), ...withDates(news)],
								lastPage: news.length < NEWS_PAGE_SIZE,
							}),
						),
						catchError(() => EMPTY),
					),
				),
			),
		);

		return {
			/** Loads the next page; pages asked for quickly one after another are added in order. */
			loadMore(): void {
				const page = store.nextPage();

				patchState(store, { nextPage: page + 1 });
				loadPage(page);
			},
		};
	}),
	withHooks({
		onInit(store): void {
			store.loadMore();
		},
	}),
);
