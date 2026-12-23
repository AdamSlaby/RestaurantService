import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';

export interface Notice {
	id: number;
	text: string;
}

interface NotificationState {
	notices: readonly Notice[];
	_nextId: number;
}

/** Messages shown to the user as toasts; a text already shown is not added again. */
export const NotificationStore = signalStore(
	{ providedIn: 'root' },
	withState<NotificationState>({ notices: [], _nextId: 0 }),
	withMethods((store) => ({
		show(text: string): void {
			if (store.notices().some((notice) => notice.text === text)) {
				return;
			}

			patchState(store, ({ notices, _nextId }) => ({
				notices: [...notices, { id: _nextId, text }],
				_nextId: _nextId + 1,
			}));
		},
		dismiss(notice: Notice): void {
			patchState(store, ({ notices }) => ({ notices: notices.filter((shown) => shown.id !== notice.id) }));
		},
	})),
);
