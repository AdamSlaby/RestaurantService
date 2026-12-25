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

	const tuesday = Temporal.PlainDateTime.from('2026-12-15T17:05');
	const formats: [LocalDateFormat, string][] = [
		['time', '17:05'],
		['mediumDate', '15 gru 2026'],
		['longDate', '15 grudnia 2026'],
		['fullDate', 'wtorek, 15 grudnia 2026'],
	];

	formats.forEach(([format, text]) => {
		it(`shows a date and time in the ${format} format as "${text}"`, () => {
			const result = pipe.transform(tuesday, format);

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

	it("shows a time that the browser's own clock skips in spring", () => {
		const time = pipe.transform(Temporal.PlainDateTime.from('2026-03-29T02:30'), 'time');

		expect(time).toBe('02:30');
	});

	it('shows nothing for a missing date', () => {
		const texts = [null, undefined].map((value) => pipe.transform(value, 'longDate'));

		expect(texts).toEqual(['', '']);
	});

	it('follows the locale of the current language', () => {
		const locale = signal('pl-PL');
		const shown = pipeFollowing(locale);
		const polish = shown.transform(tuesday, 'longDate');

		locale.set('en-GB');

		expect([polish, shown.transform(tuesday, 'longDate')]).toEqual(['15 grudnia 2026', '15 December 2026']);
	});
});
