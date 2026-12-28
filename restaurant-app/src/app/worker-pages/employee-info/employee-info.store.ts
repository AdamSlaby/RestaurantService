import { computed, inject } from '@angular/core';

import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, firstValueFrom, Observable, pipe, switchMap, tap } from 'rxjs';

import { Address } from '../../model/address';
import { Credentials } from '../../model/credentials';
import { Employee } from '../../model/employee/employee';
import { EmployeeInfo } from '../../model/employee/employee-info';
import { EmployeeService } from '../../service/employee.service';
import { ErrorUtility } from '../../utility/error-utility';

/** The employee id that stands for a new employee. */
const NEW_EMPLOYEE_ID = -1;

/**
 * What the manager filled in on the employee form, in the shape of the body the backend takes, except where a control
 * needs another: the days as the datepicker's structs, `active` as the radio buttons' text.
 */
export interface EmployeeDraft {
	pesel: string;
	name: string;
	surname: string;
	phoneNr: string;
	accountNr: string;
	address: Address;
	employmentDate: NgbDateStruct | null;
	dismissalDate: NgbDateStruct | null;
	active: 'true' | 'false';
	workstationId: number | null;
	salary: number | null;
	restaurantId: number | null;
}

interface EmployeeInfoState {
	employeeId: number;
	employee: EmployeeInfo | null;
	saved: boolean;
	/** The login of an account just created, which the page shows once after saving. */
	credentials: Credentials | null;
	errors: Map<string, string>;
}

function plainDate(day: NgbDateStruct | null): Temporal.PlainDate | null {
	return day ? Temporal.PlainDate.from(day) : null;
}

/** The body the backend takes for a new or changed employee. */
function employeeOf(draft: EmployeeDraft): Employee {
	return {
		name: draft.name,
		surname: draft.surname,
		workstationId: draft.workstationId ?? 0,
		pesel: draft.pesel,
		phoneNr: draft.phoneNr,
		salary: draft.salary ?? 0,
		active: draft.active === 'true',
		accountNr: draft.accountNr,
		employmentDate: plainDate(draft.employmentDate),
		dismissalDate: plainDate(draft.dismissalDate),
		address: draft.address,
		restaurantId: draft.restaurantId ?? 0,
	};
}

/** The employee details beside the employees list: one employee loaded by id, or a new one, and saving it. */
export const EmployeeInfoStore = signalStore(
	withState<EmployeeInfoState>(() => ({
		employeeId: NEW_EMPLOYEE_ID,
		employee: null,
		saved: false,
		credentials: null,
		errors: new Map(),
	})),
	withComputed(({ employeeId }) => ({
		isNew: computed(() => employeeId() === NEW_EMPLOYEE_ID),
	})),
	withMethods((store, employeeService = inject(EmployeeService)) => ({
		/** Shows the employee with this id, or a new one for `NEW_EMPLOYEE_ID`; a later id cancels an earlier answer. */
		show: rxMethod<number>(
			pipe(
				tap((employeeId) =>
					patchState(
						store,
						{ employeeId, saved: false },
						employeeId === NEW_EMPLOYEE_ID ? { employee: null } : {},
					),
				),
				switchMap((employeeId) =>
					employeeId === NEW_EMPLOYEE_ID
						? EMPTY
						: employeeService.getEmployeeInfo(employeeId).pipe(
								tap((employee) =>
									patchState(store, {
										employee: {
											...employee,
											employmentDate: Temporal.PlainDate.from(employee.employmentDate),
											dismissalDate:
												employee.dismissalDate &&
												Temporal.PlainDate.from(employee.dismissalDate),
											schedulesInfo: employee.schedulesInfo.map((shift) => ({
												...shift,
												startShift: Temporal.PlainDateTime.from(shift.startShift),
												endShift: Temporal.PlainDateTime.from(shift.endShift),
											})),
										},
									}),
								),
								catchError(() => EMPTY),
							),
				),
			),
		),
	})),
	withMethods((store, employeeService = inject(EmployeeService)) => ({
		/** Adds the new employee or changes the shown one; false, with the reasons in `errors`, when it fails. */
		save(draft: EmployeeDraft): Promise<boolean> {
			const employee = employeeOf(draft);

			patchState(store, { errors: new Map<string, string>() });

			const failed = (error: unknown): boolean => {
				patchState(store, { errors: ErrorUtility.fieldErrors(error), saved: false });

				return false;
			};

			const answer: Observable<Credentials | null> = store.isNew()
				? employeeService.addEmployee(employee)
				: employeeService.updateEmployee(employee, store.employeeId());

			return firstValueFrom(answer).then((credentials) => {
				patchState(store, { saved: true, credentials });

				return true;
			}, failed);
		},
	})),
);
