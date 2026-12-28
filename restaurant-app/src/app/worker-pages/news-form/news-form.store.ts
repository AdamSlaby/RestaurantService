import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, pipe, switchMap, tap } from 'rxjs';

import { News } from '../../model/news/news';
import { NewsService } from '../../service/news.service';
import { SessionStore } from '../../store/session.store';
import { ErrorUtility } from '../../utility/error-utility';

/** What the worker typed and chose in the form. */
export interface NewsDraft {
	title: string;
	content: string;
	image: File | null;
}

interface NewsFormState {
	/** The news item shown; `-1` for a new one. */
	newsId: number;
	/** The shown item as loaded: its author and current picture. */
	news: News | null;
	saving: boolean;
	saved: boolean;
	/** The backend's messages per field after a rejected save. */
	errors: Map<string, string>;
}

const NEW_NEWS_ID = -1;

/** The worker news form: the news item it shows, and saving a new or changed item. */
export const NewsFormStore = signalStore(
	withState<NewsFormState>(() => ({
		newsId: NEW_NEWS_ID,
		news: null,
		saving: false,
		saved: false,
		errors: new Map<string, string>(),
	})),
	withComputed(({ newsId }) => ({
		isNew: computed(() => newsId() === NEW_NEWS_ID),
	})),
	withMethods((store, newsService = inject(NewsService), session = inject(SessionStore)) => ({
		/** Shows the news item with this id, or an empty form for `-1`; an earlier item's late answer is dropped. */
		show: rxMethod<number>(
			pipe(
				tap((newsId) =>
					patchState(store, { newsId, saved: false }, newsId === NEW_NEWS_ID ? { news: null } : {}),
				),
				switchMap((newsId) =>
					newsId === NEW_NEWS_ID
						? EMPTY
						: newsService.getNews(newsId).pipe(
								tap((news) => patchState(store, { news })),
								catchError(() => EMPTY),
							),
				),
			),
		),
		/** Sends the draft as a new item or as a change of the shown one; false, with the reasons in `errors`, when it fails. */
		save(draft: NewsDraft): Promise<boolean> {
			const data = new FormData();

			data.set('employeeId', session.employeeId() || '');

			if (draft.image) {
				data.set('image', draft.image);
			}

			data.set('title', draft.title);
			data.set('content', draft.content);
			patchState(store, { errors: new Map<string, string>(), saving: true });

			return firstValueFrom(
				store.isNew() ? newsService.addNews(data) : newsService.patchNews(data, store.newsId()),
			).then(
				() => {
					patchState(store, { saving: false, saved: true });

					return true;
				},
				(error: unknown) => {
					patchState(store, { errors: ErrorUtility.fieldErrors(error), saving: false, saved: false });

					return false;
				},
			);
		},
	})),
);
