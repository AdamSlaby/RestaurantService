import { inject, Pipe, PipeTransform } from '@angular/core';

import { dateFormat } from '../i18n/formats';
import { LanguageService } from '../i18n/language.service';
import { RESTAURANT_ZONE } from '../utility/restaurant-zone';

export type ZonedTimeFormat = 'dateTime' | 'time';

const OPTIONS: Record<ZonedTimeFormat, Intl.DateTimeFormatOptions> = {
	dateTime: { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
	time: { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
};

/**
 * A moment as the restaurant's wall-clock time, in the current language. Impure, so a language change shows; the
 * last text is kept while value, format, zone and language stay.
 */
@Pipe({ name: 'zonedTime', pure: false })
export class ZonedTimePipe implements PipeTransform {
	private readonly locale = inject(LanguageService).locale;
	private last: { key: string; value: unknown; text: string } | null = null;

	public transform(
		value: Temporal.Instant | null | undefined,
		format: ZonedTimeFormat = 'dateTime',
		timeZone = RESTAURANT_ZONE,
	): string {
		const key = `${this.locale()}|${format}|${timeZone}`;
		let last = this.last;

		if (last === null || last.key !== key || last.value !== value) {
			last = { key, value, text: this.text(value, format, timeZone) };
			this.last = last;
		}

		return last.text;
	}

	private text(value: Temporal.Instant | null | undefined, format: ZonedTimeFormat, timeZone: string): string {
		return value ? dateFormat(this.locale(), { ...OPTIONS[format], timeZone }).format(value.epochMilliseconds) : '';
	}
}
