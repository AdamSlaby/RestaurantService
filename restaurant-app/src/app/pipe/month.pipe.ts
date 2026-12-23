import { inject, Pipe, PipeTransform } from '@angular/core';

import { capitalized, dateFormat } from '../i18n/formats';
import { LanguageService } from '../i18n/language.service';

/** The name of a month, 1 (January) to 12, in the current language, starting with a capital letter; empty otherwise. */
@Pipe({ name: 'month', pure: false })
export class MonthPipe implements PipeTransform {
	private readonly locale = inject(LanguageService).locale;

	public transform(value: number): string {
		if (!Number.isInteger(value) || value < 1 || value > 12) {
			return '';
		}

		const locale = this.locale();

		return capitalized(
			dateFormat(locale, { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2000, value - 1)),
			locale,
		);
	}
}
