import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';

export interface Notice {
	id: number;
	text: string;
	kind: 'error' | 'success';
}

interface NotificationState {
	notices: readonly Notice[];
	_nextId: number;
}

/** Messages shown to the user as toasts. */
export const NotificationStore = signalStore(
	{ providedIn: 'root' },
	withState<NotificationState>({ notices: [], _nextId: 0 }),
	withMethods((store) => ({
		/** Shows an error; a text already shown is not added again. */
		show(text: string): void {
			if (store.notices().some((notice) => notice.text === text)) {
				return;
			}

			patchState(store, ({ notices, _nextId }) => ({
				notices: [...notices, { id: _nextId, text, kind: 'error' as const }],
				_nextId: _nextId + 1,
			}));
		},
		/** Shows a success; the same text already shown gives way to the new one. */
		showSuccess(text: string): void {
			patchState(store, ({ notices, _nextId }) => ({
				notices: [
					...notices.filter((notice) => notice.text !== text),
					{ id: _nextId, text, kind: 'success' as const },
				],
				_nextId: _nextId + 1,
			}));
		},
		dismiss(notice: Notice): void {
			patchState(store, ({ notices }) => ({ notices: notices.filter((shown) => shown.id !== notice.id) }));
		},
	})),
);
