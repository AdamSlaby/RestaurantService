import { EmployeeInfo } from '../../app/model/employee/employee-info';

/** A shift as the backend sends it: `LocalDateTime` wall-clock times without a zone, `2026-12-14T10:00:00`. */
export interface ShiftReply {
	id: number;
	startShift: string;
	endShift: string;
}

/** An employee's details as `GET /employee/info/{id}` returns them, with dates as the backend's strings. */
export type EmployeeInfoReply = Omit<EmployeeInfo, 'employmentDate' | 'dismissalDate' | 'schedulesInfo'> & {
	employmentDate: string;
	dismissalDate: string | null;
	schedulesInfo: ShiftReply[];
};

export function anEmployeeInfo(overrides: Partial<EmployeeInfoReply> = {}): EmployeeInfoReply {
	return {
		shortInfo: { id: 1, name: 'Jan', surname: 'Kowalski', workstationId: 1 },
		phoneNr: '123456789',
		pesel: '85031210020',
		accountNr: '12345678901234567890123456',
		salary: 4500,
		active: true,
		employmentDate: '2024-03-01',
		dismissalDate: null,
		address: { city: 'Kraków', street: 'Długa', houseNr: '5', flatNr: '2', postcode: '31-147' },
		restaurantInfo: { restaurantId: 1, city: 'Kraków', street: 'Floriańska' },
		schedulesInfo: [],
		...overrides,
	};
}

export function aShift(overrides: Partial<ShiftReply> = {}): ShiftReply {
	return {
		id: 7,
		startShift: '2026-12-14T10:00:00',
		endShift: '2026-12-14T18:00:00',
		...overrides,
	};
}
