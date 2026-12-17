import { SortEvent } from '../sort-event';

export interface EmployeeFilters {
	restaurantId: string | null;
	employeeId?: string | null;
	active: boolean | null;
	surname?: string | null;
	workstationId: number | null;
	sortEvent: SortEvent | null;
	pageNr: number;
}
