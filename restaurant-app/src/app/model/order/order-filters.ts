import { SortEvent } from '../sort-event';

export interface OrderFilters {
	restaurantId: string | null;
	orderId?: number | null;
	type: string;
	orderDate?: Date | null;
	isCompleted: boolean | null;
	sortEvent: SortEvent | null;
	pageNr: number;
}
