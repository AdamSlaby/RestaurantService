import { inject, Pipe, PipeTransform } from '@angular/core';

import { capitalized, dateFormat } from '../i18n/formats';
import { LanguageService } from '../i18n/language.service';

/**
 * The name of a month, 1 (January) to 12, in the current language, starting with a capital letter; empty otherwise.
 * Impure, so a language change shows; the last text is kept while number and language stay the same.
 */
@Pipe({ name: 'month', pure: false })
export class MonthPipe implements PipeTransform {
	private readonly locale = inject(LanguageService).locale;
	private last: { number: number; locale: string; text: string } | null = null;

	public transform(value: number): string {
		const locale = this.locale();
		let last = this.last;

		if (last === null || last.number !== value || last.locale !== locale) {
			last = { number: value, locale, text: this.text(value, locale) };
			this.last = last;
		}

		return last.text;
	}

	private text(value: number, locale: string): string {
		if (!Number.isInteger(value) || value < 1 || value > 12) {
			return '';
		}

		return capitalized(
			dateFormat(locale, { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2000, value - 1)),
			locale,
		);
	}
}
