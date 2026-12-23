import { SortEvent } from '../sort-event';

export interface NewsFilters {
	newsId?: string | null;
	employeeId?: string | null;
	title?: string | null;
	date?: Date | null;
	sortEvent: SortEvent | null;
	pageNr: number;
}
