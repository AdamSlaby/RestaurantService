/** What a list has to show: its rows, or why there are none; a failed load is reported by a toast. */
export type ListState = 'loading' | 'filled' | 'empty' | 'unmatched' | 'failed';

/** The state of a loaded list with this many rows, `narrowed` when filters may have left some out. */
export function loadedState(rows: number, narrowed: boolean): ListState {
	if (rows > 0) {
		return 'filled';
	}

	return narrowed ? 'unmatched' : 'empty';
}
