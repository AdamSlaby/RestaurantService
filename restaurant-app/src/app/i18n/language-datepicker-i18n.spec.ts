import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { LanguageDatepickerI18n } from './language-datepicker-i18n';
import { LanguageService } from './language.service';

/** The datepicker texts for a language whose locale is `locale`. */
function i18nFollowing(locale: WritableSignal<string>): LanguageDatepickerI18n {
	TestBed.configureTestingModule({ providers: [{ provide: LanguageService, useValue: { locale } }] });

	return TestBed.runInInjectionContext(() => new LanguageDatepickerI18n());
}

describe('LanguageDatepickerI18n', () => {
	it('names the weekdays from Monday, in the narrow and the short form', () => {
		const i18n = i18nFollowing(signal('pl-PL'));

		const labels = [1, 7].map((weekday) => [i18n.getWeekdayLabel(weekday), i18n.getWeekdayLabel(weekday, 'short')]);

		expect(labels).toEqual([
			['P', 'pon.'],
			['N', 'niedz.'],
		]);
	});

	it('names the months, short and full', () => {
		const i18n = i18nFollowing(signal('pl-PL'));

		const names = [i18n.getMonthShortName(12), i18n.getMonthFullName(12), i18n.getMonthFullName(13)];

		expect(names).toEqual(['gru', 'grudzień', '']);
	});

	it('names a day by its weekday and full date', () => {
		const i18n = i18nFollowing(signal('pl-PL'));

		const label = i18n.getDayAriaLabel({ year: 2026, month: 12, day: 15 });

		expect(label).toBe('wtorek, 15 grudnia 2026');
	});

	it('follows the locale of the current language', () => {
		const locale = signal('pl-PL');
		const i18n = i18nFollowing(locale);
		const polish = i18n.getMonthFullName(1);

		locale.set('en-GB');

		expect([polish, i18n.getMonthFullName(1)]).toEqual(['styczeń', 'January']);
	});
});
