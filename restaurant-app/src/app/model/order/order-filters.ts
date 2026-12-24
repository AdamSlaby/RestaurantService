import { OrderType } from '../order-type';
import { SortEvent } from '../sort-event';

export interface OrderFilters {
	restaurantId: string | null;
	orderId?: number | null;
	type: OrderType;
	orderDate?: Date | null;
	isCompleted: boolean | null;
	sortEvent: SortEvent | null;
	pageNr: number;
}
