export interface Reservation {
	restaurantId: string | null;
	name: string;
	surname: string;
	phoneNr: string;
	email: string;
	fromHour: Date;
	peopleNr: number;
	tableIds: number[];
}
