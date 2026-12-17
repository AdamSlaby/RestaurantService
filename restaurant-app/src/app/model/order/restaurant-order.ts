import { Order } from './order';

export interface RestaurantOrder {
	restaurantId: string | null;
	tableId: number;
	orders: Order[];
	price: number;
}
