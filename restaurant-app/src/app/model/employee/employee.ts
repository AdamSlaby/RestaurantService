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
	employmentDate: Temporal.PlainDate | null;
	dismissalDate: Temporal.PlainDate | null;
	address: Address;
}
