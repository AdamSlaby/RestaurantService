import { SortEvent } from '../sort-event';

export interface MealFilters {
	typeId: number | null;
	mealName: string | null;
	sortEvent: SortEvent | null;
	pageNr: number;
}
