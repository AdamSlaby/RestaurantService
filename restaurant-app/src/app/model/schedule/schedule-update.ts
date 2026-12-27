/** A changed shift, sent with its id as the calendar's button holds it (text); the backend reads it as a number. */
export interface ScheduleUpdate {
	id: string;
	startShift: Temporal.PlainDateTime;
	endShift: Temporal.PlainDateTime;
}
