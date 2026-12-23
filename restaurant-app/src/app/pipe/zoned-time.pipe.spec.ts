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
		['2026-12-14T17:30:00', '14 gru 2026, 18:30'],
		['2026-07-14T17:30:00', '14 lip 2026, 19:30'],
		['2026-12-14T23:30:00', '15 gru 2026, 00:30'],
		['2026-03-29T00:59:00', '29 mar 2026, 01:59'],
		['2026-03-29T01:00:00', '29 mar 2026, 03:00'],
		['2026-10-25T00:30:00', '25 paź 2026, 02:30'],
		['2026-10-25T01:30:00', '25 paź 2026, 02:30'],
	];

	inWarsaw.forEach(([sent, shown]) => {
		it(`shows the backend's UTC time ${sent} as ${shown} in Warsaw`, () => {
			const result = pipe.transform(sent);

			expect(result).toBe(shown);
		});
	});

	it('reads a time that names its zone as that moment', () => {
		const result = pipe.transform('2026-12-14T19:30:00+02:00');

		expect(result).toBe('14 gru 2026, 18:30');
	});

	it('shows a Date as its moment in Warsaw', () => {
		const result = pipe.transform(new Date(Date.UTC(2026, 11, 14, 17, 30)));

		expect(result).toBe('14 gru 2026, 18:30');
	});

	it('shows only the hour and minutes in the time format', () => {
		const result = pipe.transform('2026-12-14T17:05:00', 'time');

		expect(result).toBe('18:05');
	});

	const otherZones: [string, string][] = [
		['Europe/London', '17:30'],
		['America/New_York', '12:30'],
		['Pacific/Auckland', '06:30'],
	];

	otherZones.forEach(([timeZone, shown]) => {
		it(`shows the time in ${timeZone} as ${shown} when that zone is passed`, () => {
			const result = pipe.transform('2026-12-14T17:30:00', 'time', timeZone);

			expect(result).toBe(shown);
		});
	});

	const nothing: [string, Date | string | null | undefined][] = [
		['null', null],
		['undefined', undefined],
		['an empty text', ''],
		['a text that is no time', 'wczoraj'],
	];

	nothing.forEach(([name, value]) => {
		it(`shows nothing for ${name}`, () => {
			const result = pipe.transform(value);

			expect(result).toBe('');
		});
	});
});
