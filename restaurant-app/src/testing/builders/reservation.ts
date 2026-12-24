import { RestaurantShortInfo } from '../../app/model/restaurant/restaurant-short-info';
import { aRestaurantShortInfo } from './restaurant-short-info';

/** A reservation in the day's list as the backend sends it: restaurant wall-clock times without a zone. */
export interface ReservationShortInfoReply {
	id: number;
	restaurant: RestaurantShortInfo;
	tableIds: number[];
	fromHour: string;
	toHour: string;
}

/** A reservation's details as the backend sends them. */
export interface ReservationInfoReply extends Omit<ReservationShortInfoReply, 'restaurant'> {
	name: string;
	surname: string;
	email: string;
	phoneNr: string;
}

/** Far enough ahead that the reservation has not started whenever the test runs. */
export function aReservationShortInfo(overrides: Partial<ReservationShortInfoReply> = {}): ReservationShortInfoReply {
	return {
		id: 8,
		restaurant: aRestaurantShortInfo(),
		tableIds: [3],
		fromHour: '2099-12-31T19:00:00',
		toHour: '2099-12-31T21:00:00',
		...overrides,
	};
}

export function aReservationInfo(overrides: Partial<ReservationInfoReply> = {}): ReservationInfoReply {
	return {
		id: 8,
		tableIds: [3],
		fromHour: '2099-12-31T19:00:00',
		toHour: '2099-12-31T21:00:00',
		name: 'Anna',
		surname: 'Nowak',
		email: 'anna.nowak@example.pl',
		phoneNr: '123456789',
		...overrides,
	};
}
