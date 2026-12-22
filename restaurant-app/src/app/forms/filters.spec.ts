import { withoutEmpty } from './filters';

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
