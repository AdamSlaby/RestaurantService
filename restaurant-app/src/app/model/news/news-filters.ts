import { SortEvent } from '../sort-event';

export interface NewsFilters {
	newsId?: string | null;
	employeeId?: string | null;
	title?: string | null;
	date?: Temporal.PlainDate | null;
	sortEvent: SortEvent | null;
	pageNr: number;
}
