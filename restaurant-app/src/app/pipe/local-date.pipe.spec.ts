import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { translationsIn } from '../../testing/translations';
import { LanguageService } from '../i18n/language.service';
import { LocalDateFormat, LocalDatePipe } from './local-date.pipe';

/** A pipe whose language's locale is `locale`. */
function pipeFollowing(locale: WritableSignal<string>): LocalDatePipe {
	TestBed.resetTestingModule();
	TestBed.configureTestingModule({ providers: [{ provide: LanguageService, useValue: { locale } }] });

	return TestBed.runInInjectionContext(() => new LocalDatePipe());
}

describe('LocalDatePipe', () => {
	let pipe: LocalDatePipe;

	beforeEach(async () => {
		await translationsIn({});
		pipe = TestBed.runInInjectionContext(() => new LocalDatePipe());
	});

	const localTuesday = new Date(2026, 11, 15, 17, 5);
	const formats: [LocalDateFormat, string][] = [
		['time', '17:05'],
		['mediumDate', '15 gru 2026'],
		['longDate', '15 grudnia 2026'],
		['fullDate', 'wtorek, 15 grudnia 2026'],
	];

	formats.forEach(([format, text]) => {
		it(`shows a local date in the ${format} format as "${text}"`, () => {
			const result = pipe.transform(localTuesday, format);

			expect(result).toBe(text);
		});
	});

	it('shows a calendar day', () => {
		const day = pipe.transform(Temporal.PlainDate.from('2026-12-15'), 'fullDate');

		expect(day).toBe('wtorek, 15 grudnia 2026');
	});

	it('shows a time without a day', () => {
		const time = pipe.transform(Temporal.PlainTime.from('08:05'), 'time');

		expect(time).toBe('08:05');
	});

	it('reads a date and time without a zone as local time', () => {
		const time = pipe.transform('2026-12-15T17:05:00', 'time');

		expect(time).toBe('17:05');
	});

	it('reads a day without a time as local midnight', () => {
		const day = pipe.transform('2026-12-15', 'fullDate');

		expect(day).toBe('wtorek, 15 grudnia 2026');
	});

	it('shows the moment in the zone it is given', () => {
		const lateInUtc = Date.UTC(2026, 11, 15, 23, 30);

		const texts = [pipe.transform(lateInUtc, 'longDate', 'UTC'), pipe.transform(lateInUtc, 'time', 'UTC')];

		expect(texts).toEqual(['15 grudnia 2026', '23:30']);
	});

	it('shows nothing for a missing or unreadable date', () => {
		const texts = [null, undefined, '', 'no date'].map((value) => pipe.transform(value, 'longDate'));

		expect(texts).toEqual(['', '', '', '']);
	});

	it('follows the locale of the current language', () => {
		const locale = signal('pl-PL');
		const shown = pipeFollowing(locale);
		const polish = shown.transform(localTuesday, 'longDate');

		locale.set('en-GB');

		expect([polish, shown.transform(localTuesday, 'longDate')]).toEqual(['15 grudnia 2026', '15 December 2026']);
	});
});
