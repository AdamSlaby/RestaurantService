import { inject, Pipe, PipeTransform } from '@angular/core';

import { dateFormat } from '../i18n/formats';
import { LanguageService } from '../i18n/language.service';

export type LocalDateFormat = 'time' | 'mediumDate' | 'longDate' | 'fullDate';

/** `Date`, text and number are left until every page holds `Temporal` values. */
type LocalValue = Temporal.PlainDate | Temporal.PlainTime | Date | string | number;

/** Any day: only the time of a `PlainTime` is shown. */
const SOME_DAY = '2000-01-01';

const OPTIONS: Record<LocalDateFormat, Intl.DateTimeFormatOptions> = {
	time: { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
	mediumDate: { day: 'numeric', month: 'short', year: 'numeric' },
	longDate: { day: 'numeric', month: 'long', year: 'numeric' },
	fullDate: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
};

/**
 * A date or time in the current language's format, read as Angular's `date` pipe reads it: a day without a time
 * ("2026-12-15") is local midnight, a date and time without a zone is local time. `timeZone` (an IANA name such
 * as `UTC`) is the zone it is shown in; without it, the browser's. Impure, so a language change shows; the last
 * text is kept while value, format, zone and language stay the same.
 */
@Pipe({ name: 'localDate', pure: false })
export class LocalDatePipe implements PipeTransform {
	private readonly locale = inject(LanguageService).locale;
	private last: { key: string; value: unknown; text: string } | null = null;

	public transform(value: LocalValue | null | undefined, format: LocalDateFormat, timeZone?: string): string {
		const key = `${this.locale()}|${format}|${timeZone ?? ''}`;

		let last = this.last;

		if (last === null || last.key !== key || last.value !== value) {
			last = { key, value, text: this.text(value, format, timeZone) };
			this.last = last;
		}

		return last.text;
	}

	private text(value: LocalValue | null | undefined, format: LocalDateFormat, timeZone?: string): string {
		if (value instanceof Temporal.PlainTime) {
			const moment = Temporal.PlainDate.from(SOME_DAY).toZonedDateTime({ timeZone: 'UTC', plainTime: value });

			return dateFormat(this.locale(), { ...OPTIONS[format], timeZone: 'UTC' }).format(moment.epochMilliseconds);
		}

		if (value instanceof Temporal.PlainDate) {
			const midnight = value.toZonedDateTime('UTC');

			return dateFormat(this.locale(), { ...OPTIONS[format], timeZone: 'UTC' }).format(
				midnight.epochMilliseconds,
			);
		}

		const moment = LocalDatePipe.toDate(value);

		if (moment === null || Number.isNaN(moment.getTime())) {
			return '';
		}

		return dateFormat(this.locale(), { ...OPTIONS[format], timeZone }).format(moment);
	}

	private static toDate(value: Date | string | number | null | undefined): Date | null {
		if (value == null || value === '') {
			return null;
		}

		if (value instanceof Date || typeof value === 'number') {
			return new Date(value);
		}

		const day = /^(\d{4})-(\d\d)-(\d\d)$/.exec(value);

		return day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(value);
	}
}
