import { inject, Pipe, PipeTransform } from '@angular/core';

import { dateFormat } from '../i18n/formats';
import { LanguageService } from '../i18n/language.service';

export type ZonedTimeFormat = 'dateTime' | 'time';

const OPTIONS: Record<ZonedTimeFormat, Intl.DateTimeFormatOptions> = {
	dateTime: { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
	time: { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
};

@Pipe({ name: 'zonedTime', pure: false })
export class ZonedTimePipe implements PipeTransform {
	private readonly locale = inject(LanguageService).locale;

	public transform(
		value: Date | string | null | undefined,
		format: ZonedTimeFormat = 'dateTime',
		timeZone = 'Europe/Warsaw',
	): string {
		if (value === null || value === undefined || value === '') {
			return '';
		}

		const moment = value instanceof Date ? value : new Date(ZonedTimePipe.asUtc(value));

		if (Number.isNaN(moment.getTime())) {
			return '';
		}

		return dateFormat(this.locale(), { ...OPTIONS[format], timeZone }).format(moment);
	}

	private static asUtc(value: string): string {
		return /(Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`;
	}
}
