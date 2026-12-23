import { inject, Pipe, PipeTransform } from '@angular/core';

import { capitalized, dateFormat } from '../i18n/formats';
import { LanguageService } from '../i18n/language.service';

/**
 * The name of a weekday, 1 (Monday) to 7 (Sunday), in the current language, starting with a capital letter.
 * Impure, so a language change shows; the last text is kept while number and language stay the same.
 */
@Pipe({ name: 'day', pure: false })
export class DayPipe implements PipeTransform {
	private readonly locale = inject(LanguageService).locale;
	private last: { number: number; locale: string; text: string } | null = null;

	public transform(dayNr: number): string {
		const locale = this.locale();
		let last = this.last;

		if (last === null || last.number !== dayNr || last.locale !== locale) {
			last = { number: dayNr, locale, text: this.text(dayNr, locale) };
			this.last = last;
		}

		return last.text;
	}

	private text(dayNr: number, locale: string): string {
		if (!Number.isInteger(dayNr) || dayNr < 1 || dayNr > 7) {
			throw new Error('Invalid day number');
		}

		// 1 May 2000 was a Monday.
		return capitalized(
			dateFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2000, 4, dayNr)),
			locale,
		);
	}
}
