import { NgbDateStruct, NgbTimeStruct } from '@ng-bootstrap/ng-bootstrap';

/**
 * Conversions between the backend's dates, JavaScript `Date` and ng-bootstrap's pickers. Calendar days are
 * handled in UTC (the backend's `LocalDate` and the app's UTC midnights), never in the browser's local time.
 */
export class DateUtility {
	/** The calendar day of a backend date ('2024-03-01') or of a `Date` at its UTC midnight, read in UTC. */
	public static calendarDayOf(value: Date | string): NgbDateStruct {
		const date = value instanceof Date ? value : new Date(value);

		return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
	}

	/** The calendar day a `Date` falls on in the browser's own time zone. */
	public static localDayOf(date: Date): NgbDateStruct {
		return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() };
	}

	/** Midnight UTC of a calendar day: how the app sends a calendar day to the backend. */
	public static utcMidnightOf(day: NgbDateStruct): Date {
		return new Date(Date.UTC(day.year, day.month - 1, day.day));
	}

	/** A restaurant wall-clock time on a calendar day, written as the same digits in UTC, as the backend expects. */
	public static wallClockAsUtc(day: NgbDateStruct, time: NgbTimeStruct): Date {
		return new Date(Date.UTC(day.year, day.month - 1, day.day, time.hour, time.minute, time.second));
	}

	public static getUtcDAte(date: Date): number {
		return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours(), date.getMinutes());
	}

	public static mapNgbTimeStructToDate(time: NgbTimeStruct): Date {
		return DateUtility.wallClockAsUtc(DateUtility.localDayOf(new Date()), time);
	}

	/** Reads a backend time without a zone as UTC; a time naming its zone, or a Date, stays that moment. */
	public static parseAsUtc(value: string | Date): Date {
		if (value instanceof Date) {
			return value;
		}

		return new Date(/(Z|[+-]\d\d:?\d\d)$/.test(value) ? value : `${value}Z`);
	}

	public static mapNgbDateStructToDateString(date: NgbDateStruct): string {
		return DateUtility.utcMidnightOf(date).toUTCString();
	}
}
