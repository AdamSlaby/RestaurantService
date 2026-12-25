export interface Reservation {
	restaurantId: string | null;
	name: string;
	surname: string;
	phoneNr: string;
	email: string;
	fromHour: Temporal.PlainDateTime;
	peopleNr: number;
	tableIds: number[];
}
