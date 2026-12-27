import { RestaurantShortInfo } from '../restaurant/restaurant-short-info';
import { OrderInfo } from './order-info';

export interface RestaurantOrderInfo {
	id: number;
	tableId: number;
	restaurantInfo: RestaurantShortInfo;
	orderDate: Temporal.Instant;
	deliveryDate: Temporal.Instant | null;
	orders: OrderInfo[];
	price: number;
}
