import { SortEvent } from '../sort-event';

export interface InvoiceFilters {
	restaurantId: string | null;
	nr: string;
	date?: Date | null;
	sellerName: string;
	sortEvent: SortEvent | null;
	pageNr: number;
}
