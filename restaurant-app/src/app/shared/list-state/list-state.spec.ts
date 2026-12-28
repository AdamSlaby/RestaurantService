import { ListState, loadedState } from './list-state';

describe('loadedState', () => {
	const cases: [string, number, boolean, ListState][] = [
		['a list with rows', 2, false, 'filled'],
		['a filtered list with rows', 2, true, 'filled'],
		['a list with nothing in it', 0, false, 'empty'],
		['a list whose filters match nothing', 0, true, 'unmatched'],
	];

	cases.forEach(([description, rows, narrowed, expected]) => {
		it(`calls ${description} ${expected}`, () => {
			const state = loadedState(rows, narrowed);

			expect(state).toBe(expected);
		});
	});
});
