import { SortEvent } from '../sort-event';

export interface InvoiceFilters {
	restaurantId: string | null;
	nr: string;
	date?: Temporal.PlainDate | null;
	sellerName: string;
	sortEvent: SortEvent | null;
	pageNr: number;
}
