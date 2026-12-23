import { inject, Pipe, PipeTransform } from '@angular/core';

import { capitalized, dateFormat } from '../i18n/formats';
import { LanguageService } from '../i18n/language.service';

/** The name of a weekday, 1 (Monday) to 7 (Sunday), in the current language, starting with a capital letter. */
@Pipe({ name: 'day', pure: false })
export class DayPipe implements PipeTransform {
	private readonly locale = inject(LanguageService).locale;

	public transform(dayNr: number): string {
		if (!Number.isInteger(dayNr) || dayNr < 1 || dayNr > 7) {
			throw new Error('Invalid day number');
		}

		const locale = this.locale();

		// 1 May 2000 was a Monday.
		return capitalized(
			dateFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(Date.UTC(2000, 4, dayNr)),
			locale,
		);
	}
}
