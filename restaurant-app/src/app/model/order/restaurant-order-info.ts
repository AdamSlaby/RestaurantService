import { RestaurantShortInfo } from '../restaurant/restaurant-short-info';
import { OrderInfo } from './order-info';

export interface RestaurantOrderInfo {
	id: number;
	tableId: number;
	restaurantInfo: RestaurantShortInfo;
	orderDate: Date;
	deliveryDate: string | null;
	orders: OrderInfo[];
	price: number;
}
