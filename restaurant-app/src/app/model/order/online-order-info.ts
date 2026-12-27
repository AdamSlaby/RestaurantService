import { Address } from '../address';
import { PaymentMethod } from '../payment-method';
import { RestaurantShortInfo } from '../restaurant/restaurant-short-info';
import { OrderInfo } from './order-info';

export interface OnlineOrderInfo {
	id: number;
	restaurantInfo: RestaurantShortInfo;
	name: string;
	surname: string;
	email: string;
	phoneNr: string;
	address: Address;
	floor: number | null;
	orderDate: Temporal.Instant;
	paid: boolean;
	deliveryDate: Temporal.Instant | null;
	paymentMethod: PaymentMethod;
	orders: OrderInfo[];
	price: number;
}
