import { OrderType } from '../order-type';

export interface OrderShortInfo {
	id: number;
	type: OrderType;
	price: number;
	orderDate: Temporal.Instant;
	completed: boolean;
}
