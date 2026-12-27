import { Address } from '../address';
import { Table } from '../table';

/** A day's opening hours on the restaurant form: a new restaurant's days have no id and no times yet. */
export interface RestaurantOpeningHour {
	hourId: number | null;
	weekDayNr: number;
	fromHour: Temporal.PlainTime | null;
	toHour: Temporal.PlainTime | null;
}

export interface Restaurant {
	restaurantId: number | null;
	address: Address;
	email: string;
	phoneNr: string;
	deliveryFee: number;
	minimalDeliveryPrice: number;
	openingHours: RestaurantOpeningHour[];
	tables: Table[];
}
