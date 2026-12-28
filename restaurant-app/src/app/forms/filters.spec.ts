import { isNarrowed, withoutEmpty } from './filters';

describe('withoutEmpty', () => {
	it('keeps the entries that hold a value, also false and 0', () => {
		const kept = withoutEmpty({ name: 'Anna', active: false, page: 0 });

		expect(kept).toEqual({ name: 'Anna', active: false, page: 0 });
	});

	const empty: [string, unknown][] = [
		['empty text', ''],
		['null', null],
		['undefined', undefined],
	];

	empty.forEach(([description, value]) => {
		it(`leaves out an entry holding ${description}`, () => {
			const kept = withoutEmpty({ name: 'Anna', other: value });

			expect(kept).toStrictEqual({ name: 'Anna' });
		});
	});
});

describe('isNarrowed', () => {
	it('is true once one filter is set, also to false', () => {
		const narrowed = isNarrowed({ name: '', completed: false });

		expect(narrowed).toBe(true);
	});

	it('is false while every filter is empty', () => {
		const narrowed = isNarrowed({ name: '', date: null, title: undefined });

		expect(narrowed).toBe(false);
	});
});
