import { DateUtility } from './date-utility';

describe('DateUtility', () => {
	describe('calendarDayOf', () => {
		it('reads a date the backend sends as that calendar day in every time zone', () => {
			const result = DateUtility.calendarDayOf('2024-03-01');

			expect(result).toEqual({ year: 2024, month: 3, day: 1 });
		});

		it('reads a Date at midnight UTC as its calendar day in every time zone', () => {
			const utcMidnight = new Date(Date.UTC(2026, 11, 31));

			const result = DateUtility.calendarDayOf(utcMidnight);

			expect(result).toEqual({ year: 2026, month: 12, day: 31 });
		});
	});

	describe('localDayOf', () => {
		it('gives the day a Date falls on in local time, also just before midnight', () => {
			const lateEvening = new Date(2026, 0, 1, 23, 59);

			const result = DateUtility.localDayOf(lateEvening);

			expect(result).toEqual({ year: 2026, month: 1, day: 1 });
		});
	});

	describe('utcMidnightOf', () => {
		it('returns midnight UTC of the calendar day', () => {
			const result = DateUtility.utcMidnightOf({ year: 2024, month: 3, day: 1 });

			expect(result.toISOString()).toBe('2024-03-01T00:00:00.000Z');
		});

		it('keeps the last day of the year in that year', () => {
			const result = DateUtility.utcMidnightOf({ year: 2026, month: 12, day: 31 });

			expect(result.toISOString()).toBe('2026-12-31T00:00:00.000Z');
		});
	});

	describe('wallClockAsUtc', () => {
		it('writes a wall-clock time on a day as the same digits in UTC', () => {
			const result = DateUtility.wallClockAsUtc(
				{ year: 2026, month: 12, day: 15 },
				{ hour: 17, minute: 5, second: 30 },
			);

			expect(result.toISOString()).toBe('2026-12-15T17:05:30.000Z');
		});

		it('keeps a time just before midnight on its day', () => {
			const result = DateUtility.wallClockAsUtc(
				{ year: 2026, month: 12, day: 31 },
				{ hour: 23, minute: 59, second: 59 },
			);

			expect(result.toISOString()).toBe('2026-12-31T23:59:59.000Z');
		});
	});

	describe('getUtcDAte', () => {
		it('returns the local date and time as the same wall-clock time in UTC, without seconds', () => {
			const localTime = new Date(2026, 11, 8, 14, 30, 45);

			const result = DateUtility.getUtcDAte(localTime);

			expect(new Date(result).toISOString()).toBe('2026-12-08T14:30:00.000Z');
		});

		it('keeps local midnight on the same calendar day in UTC', () => {
			const localMidnight = new Date(2027, 0, 1, 0, 0, 0);

			const result = DateUtility.getUtcDAte(localMidnight);

			expect(new Date(result).toISOString()).toBe('2027-01-01T00:00:00.000Z');
		});
	});
});
