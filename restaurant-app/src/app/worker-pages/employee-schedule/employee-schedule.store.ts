import { computed, inject } from '@angular/core';

import { EventInput } from '@fullcalendar/core';
import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { firstValueFrom, pipe, tap } from 'rxjs';

import { Schedule } from '../../model/schedule/schedule';
import { ScheduleInfo } from '../../model/schedule/schedule-info';
import { ScheduleUpdate } from '../../model/schedule/schedule-update';
import { EmployeeService } from '../../service/employee.service';
import { ErrorUtility } from '../../utility/error-utility';

const SAVE_ERROR = 'employees.schedule.dialog.saveFailed';

interface EmployeeScheduleState {
	shifts: ScheduleInfo[];
	/** The backend's messages by field, from the last shift it refused. */
	errors: Map<string, string>;
	/** Shown when a shift could not be saved and the backend named no field. */
	saveError: string | null;
}

function withTimes(shift: ScheduleInfo): ScheduleInfo {
	return {
		...shift,
		startShift: Temporal.PlainDateTime.from(shift.startShift),
		endShift: Temporal.PlainDateTime.from(shift.endShift),
	};
}

/** An employee's shifts in the week calendar: adding, changing and removing one. */
export const EmployeeScheduleStore = signalStore(
	withState<EmployeeScheduleState>(() => ({ shifts: [], errors: new Map(), saveError: null })),
	withComputed(({ shifts }) => ({
		/** The shifts as the calendar shows them, the id as text as the calendar keeps it. */
		events: computed((): EventInput[] =>
			shifts().map((shift) => ({
				id: shift.id.toString(),
				start: shift.startShift.toString(),
				end: shift.endShift.toString(),
			})),
		),
	})),
	withMethods((store, employeeService = inject(EmployeeService)) => {
		const failed = (error: unknown): boolean => {
			const errors = ErrorUtility.fieldErrors(error);

			patchState(store, { errors, saveError: errors.size > 0 ? null : SAVE_ERROR });

			return false;
		};

		return {
			/** Shows the shifts loaded with the employee, again whenever they change. */
			follow: rxMethod<ScheduleInfo[]>(pipe(tap((shifts) => patchState(store, { shifts })))),
			clearErrors(): void {
				patchState(store, { errors: new Map<string, string>(), saveError: null });
			},
			/** Adds the shift; false, with the reasons in state, when it fails. */
			add(schedule: Schedule): Promise<boolean> {
				patchState(store, { errors: new Map<string, string>(), saveError: null });

				return firstValueFrom(employeeService.addScheduleForEmployee(schedule)).then((added) => {
					patchState(store, { shifts: [...store.shifts(), withTimes(added)] });

					return true;
				}, failed);
			},
			/** Changes the shift's hours; false, with the reasons in state, when it fails. */
			change(schedule: ScheduleUpdate): Promise<boolean> {
				patchState(store, { errors: new Map<string, string>(), saveError: null });

				return firstValueFrom(employeeService.updateEmployeeSchedule(schedule)).then((changed) => {
					patchState(store, {
						shifts: store.shifts().map((shift) =>
							shift.id.toString() === schedule.id
								? {
										...shift,
										startShift: Temporal.PlainDateTime.from(changed.startShift),
										endShift: Temporal.PlainDateTime.from(changed.endShift),
									}
								: shift,
						),
					});

					return true;
				}, failed);
			},
			/** Removes the shift; a failure leaves it, as the interceptor's toast says why. */
			remove(scheduleId: string): Promise<void> {
				return firstValueFrom(employeeService.removeEmployeeSchedule(scheduleId)).then(
					() =>
						patchState(store, {
							shifts: store.shifts().filter((shift) => shift.id.toString() !== scheduleId),
						}),
					() => undefined,
				);
			},
		};
	}),
);
