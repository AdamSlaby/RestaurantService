import { Order } from '../model/order/order';
import { OrderInfo } from '../model/order/order-info';

export class MapperUtility {
	public static mapOrderInfoToOrder(info: OrderInfo): Order {
		return {
			dishId: info.dishId,
			name: info.name,
			amount: info.amount,
			price: info.price,
		} as Order;
	}
}
