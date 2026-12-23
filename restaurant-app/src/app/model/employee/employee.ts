import { Address } from '../address';

export interface Employee {
	restaurantId: number;
	name: string;
	surname: string;
	workstationId: number;
	phoneNr: string;
	pesel: string;
	accountNr: string;
	salary: number;
	active: boolean;
	employmentDate: Date | null;
	dismissalDate: Date | null;
	address: Address;
}
