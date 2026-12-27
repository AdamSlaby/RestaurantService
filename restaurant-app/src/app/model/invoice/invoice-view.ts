import { Address } from '../address';
import { RestaurantShortInfo } from '../restaurant/restaurant-short-info';
import { GoodView } from './good-view';

export interface InvoiceView {
	nr: string;
	restaurantId: number;
	restaurantInfo: RestaurantShortInfo | null;
	date: Temporal.PlainDate;
	sellerName: string;
	buyerName: string;
	sellerAddress: Address;
	buyerAddress: Address;
	sellerNip: string;
	buyerNip: string;
	completionDate: Temporal.PlainDate;
	price: number;
	goods: GoodView[];
}
