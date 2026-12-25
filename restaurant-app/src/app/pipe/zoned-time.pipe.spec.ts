import { TestBed } from '@angular/core/testing';

import { translationsIn } from '../../testing/translations';
import { ZonedTimePipe } from './zoned-time.pipe';

describe('ZonedTimePipe', () => {
	let pipe: ZonedTimePipe;

	beforeEach(async () => {
		await translationsIn({});
		pipe = TestBed.runInInjectionContext(() => new ZonedTimePipe());
	});

	const inWarsaw: [string, string][] = [
		['2026-12-14T17:30:00Z', '14 gru 2026, 18:30'],
		['2026-07-14T17:30:00Z', '14 lip 2026, 19:30'],
		['2026-12-14T23:30:00Z', '15 gru 2026, 00:30'],
		['2026-03-29T00:59:00Z', '29 mar 2026, 01:59'],
		['2026-03-29T01:00:00Z', '29 mar 2026, 03:00'],
		['2026-10-25T00:30:00Z', '25 paź 2026, 02:30'],
		['2026-10-25T01:30:00Z', '25 paź 2026, 02:30'],
	];

	inWarsaw.forEach(([sent, shown]) => {
		it(`shows the moment ${sent} as ${shown} in Warsaw`, () => {
			const result = pipe.transform(Temporal.Instant.from(sent));

			expect(result).toBe(shown);
		});
	});

	it('shows only the hour and minutes in the time format', () => {
		const result = pipe.transform(Temporal.Instant.from('2026-12-14T17:05:00Z'), 'time');

		expect(result).toBe('18:05');
	});

	const otherZones: [string, string][] = [
		['Europe/London', '17:30'],
		['America/New_York', '12:30'],
		['Pacific/Auckland', '06:30'],
	];

	otherZones.forEach(([timeZone, shown]) => {
		it(`shows the time in ${timeZone} as ${shown} when that zone is passed`, () => {
			const result = pipe.transform(Temporal.Instant.from('2026-12-14T17:30:00Z'), 'time', timeZone);

			expect(result).toBe(shown);
		});
	});

	[null, undefined].forEach((value) => {
		it(`shows nothing for ${value}`, () => {
			const result = pipe.transform(value);

			expect(result).toBe('');
		});
	});
});
