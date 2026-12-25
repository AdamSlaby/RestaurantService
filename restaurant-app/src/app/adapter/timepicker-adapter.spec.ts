import { NgbPlainTimeAdapter } from './timepicker-adapter';

describe('NgbPlainTimeAdapter', () => {
	const adapter = new NgbPlainTimeAdapter();

	describe('fromModel', () => {
		it('shows the hour, the minute and the second of the time', () => {
			const result = adapter.fromModel(Temporal.PlainTime.from('14:30:15'));

			expect(result).toEqual({ hour: 14, minute: 30, second: 15 });
		});

		it('shows midnight, which is no missing time', () => {
			const result = adapter.fromModel(Temporal.PlainTime.from('00:00'));

			expect(result).toEqual({ hour: 0, minute: 0, second: 0 });
		});

		it('shows nothing for a missing time', () => {
			const result = adapter.fromModel(null);

			expect(result).toBeNull();
		});
	});

	describe('toModel', () => {
		it('stores the picked time', () => {
			const result = adapter.toModel({ hour: 22, minute: 45, second: 0 });

			expect(result?.toString()).toBe('22:45:00');
		});

		it('stores nothing when no time is picked', () => {
			const result = adapter.toModel(null);

			expect(result).toBeNull();
		});
	});
});
