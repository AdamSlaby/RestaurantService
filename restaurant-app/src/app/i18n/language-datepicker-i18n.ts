import { inject, Service } from '@angular/core';

import { NgbDatepickerI18n, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

import { dateFormat } from './formats';
import { LanguageService } from './language.service';

/**
 * ng-bootstrap's datepicker texts in the current language: its default does the same with `Intl`, but in the
 * locale fixed at start. A calendar already open shows a new language from its next month or the next time it opens.
 */
@Service()
export class LanguageDatepickerI18n extends NgbDatepickerI18n {
	private readonly locale = inject(LanguageService).locale;

	public getWeekdayLabel(
		weekday: number,
		width: Exclude<Intl.DateTimeFormatOptions['weekday'], undefined> = 'narrow',
	): string {
		// 1 May 2000 was a Monday; `weekday` is 1 (Monday) to 7 (Sunday).
		return dateFormat(this.locale(), { weekday: width, timeZone: 'UTC' }).format(Date.UTC(2000, 4, weekday));
	}

	public getMonthShortName(month: number): string {
		return this.monthName(month, 'short');
	}

	public getMonthFullName(month: number): string {
		return this.monthName(month, 'long');
	}

	public getDayAriaLabel(date: NgbDateStruct): string {
		return dateFormat(this.locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
			new Date(date.year, date.month - 1, date.day),
		);
	}

	private monthName(month: number, width: 'short' | 'long'): string {
		return month >= 1 && month <= 12
			? dateFormat(this.locale(), { month: width, timeZone: 'UTC' }).format(Date.UTC(2000, month - 1))
			: '';
	}
}
