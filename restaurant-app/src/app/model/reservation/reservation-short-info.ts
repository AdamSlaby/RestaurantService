import { RestaurantShortInfo } from '../restaurant/restaurant-short-info';

export interface ReservationShortInfo {
	id: number;
	restaurant: RestaurantShortInfo;
	tableIds: number[];
	fromHour: Date;
	toHour: Date;
}
