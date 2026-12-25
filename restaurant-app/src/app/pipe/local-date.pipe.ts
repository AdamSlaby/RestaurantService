import { inject, Pipe, PipeTransform } from '@angular/core';

import { dateFormat } from '../i18n/formats';
import { LanguageService } from '../i18n/language.service';

export type LocalDateFormat = 'time' | 'mediumDate' | 'longDate' | 'fullDate';

/** What a calendar and a clock on the wall show: a day, a time, or both, without a zone. */
type LocalValue = Temporal.PlainDate | Temporal.PlainTime | Temporal.PlainDateTime;

/** Any day: only the time of a `PlainTime` is shown. */
const SOME_DAY = '2000-01-01';

const OPTIONS: Record<LocalDateFormat, Intl.DateTimeFormatOptions> = {
	time: { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
	mediumDate: { day: 'numeric', month: 'short', year: 'numeric' },
	longDate: { day: 'numeric', month: 'long', year: 'numeric' },
	fullDate: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
};

/** The value read on a clock in UTC, so that a formatter in UTC writes its own digits. */
function momentInUtc(value: LocalValue): number {
	if (value instanceof Temporal.PlainTime) {
		return Temporal.PlainDate.from(SOME_DAY).toZonedDateTime({ timeZone: 'UTC', plainTime: value })
			.epochMilliseconds;
	}

	return value.toZonedDateTime('UTC').epochMilliseconds;
}

/**
 * A day, a time or both in the current language's format, the same in every browser's zone. Impure, so a language
 * change shows; the last text is kept while value, format and language stay the same.
 */
@Pipe({ name: 'localDate', pure: false })
export class LocalDatePipe implements PipeTransform {
	private readonly locale = inject(LanguageService).locale;
	private last: { key: string; value: unknown; text: string } | null = null;

	public transform(value: LocalValue | null | undefined, format: LocalDateFormat): string {
		const key = `${this.locale()}|${format}`;

		let last = this.last;

		if (last === null || last.key !== key || last.value !== value) {
			last = { key, value, text: this.text(value, format) };
			this.last = last;
		}

		return last.text;
	}

	private text(value: LocalValue | null | undefined, format: LocalDateFormat): string {
		return value
			? dateFormat(this.locale(), { ...OPTIONS[format], timeZone: 'UTC' }).format(momentInUtc(value))
			: '';
	}
}
