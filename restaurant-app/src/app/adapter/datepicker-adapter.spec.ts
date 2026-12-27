import { NgbPlainDateAdapter } from './datepicker-adapter';

describe('NgbPlainDateAdapter', () => {
	const adapter = new NgbPlainDateAdapter();

	describe('fromModel', () => {
		it('shows the day, with January as month 1', () => {
			const result = adapter.fromModel(Temporal.PlainDate.from('2026-01-08'));

			expect(result).toEqual({ year: 2026, month: 1, day: 8 });
		});

		[null, '', '2026-13-45'].forEach((value) => {
			it(`shows nothing for ${JSON.stringify(value)}`, () => {
				const result = adapter.fromModel(value);

				expect(result).toBeNull();
			});
		});
	});

	describe('toModel', () => {
		it('stores the picked day', () => {
			const result = adapter.toModel({ year: 2026, month: 12, day: 8 });

			expect(result?.toString()).toBe('2026-12-08');
		});

		it('stores nothing when no day is picked', () => {
			const result = adapter.toModel(null);

			expect(result).toBeNull();
		});
	});
});
