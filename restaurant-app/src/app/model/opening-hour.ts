export interface OpeningHour {
	hourId: number;
	weekDayNr: number;
	fromHour: Temporal.PlainTime;
	toHour: Temporal.PlainTime;
}
