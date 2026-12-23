import { SortEvent } from '../sort-event';

export interface MealFilters {
	typeId: number | null;
	/** Left out until a name is searched for. */
	mealName?: string | null;
	sortEvent: SortEvent | null;
	pageNr: number;
}
