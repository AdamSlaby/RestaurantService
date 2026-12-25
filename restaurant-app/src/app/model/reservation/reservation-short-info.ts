import { RestaurantShortInfo } from '../restaurant/restaurant-short-info';

export interface ReservationShortInfo {
	id: number;
	restaurant: RestaurantShortInfo;
	tableIds: number[];
	fromHour: Temporal.PlainDateTime;
	toHour: Temporal.PlainDateTime;
}
