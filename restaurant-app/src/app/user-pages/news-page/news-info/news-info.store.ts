import { inject } from '@angular/core';

import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, pipe, switchMap, tap } from 'rxjs';

import { NewsInfo } from '../../../model/news/news-info';
import { NewsService } from '../../../service/news.service';

interface NewsInfoState {
	news: NewsInfo | null;
}

/** The public page of one news item. */
export const NewsInfoStore = signalStore(
	withState<NewsInfoState>({ news: null }),
	withMethods((store, newsService = inject(NewsService)) => ({
		show: rxMethod<number>(
			pipe(
				switchMap((newsId) =>
					newsService.getNewsInfo(newsId).pipe(
						tap((news) =>
							patchState(store, { news: { ...news, date: Temporal.PlainDate.from(news.date) } }),
						),
						catchError(() => EMPTY),
					),
				),
			),
		),
	})),
);
