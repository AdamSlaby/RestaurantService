import { Component, effect, inject, input, output, signal, untracked } from '@angular/core';
import { apply, disabled, form, FormRoot, min, required } from '@angular/forms/signals';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserCircle, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';

import { BusyDirective } from '../../directive/busy.directive';
import { addressSchema } from '../../forms/address-schema';
import { personId, requiredMatching } from '../../forms/rules';
import { serverErrors } from '../../forms/server-errors';
import { hasVisibleErrors } from '../../forms/visible-errors';
import { EmployeeInfo } from '../../model/employee/employee-info';
import { RegexPattern } from '../../model/regex-pattern';
import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { WorkstationListView } from '../../model/workstation/workstation-list-view';
import { EmployeeJobComponent } from '../employee-job/employee-job.component';
import { EmployeePersonalComponent } from '../employee-personal/employee-personal.component';
import { EmployeeScheduleComponent } from '../employee-schedule/employee-schedule.component';
import { EmployeeDraft, EmployeeInfoStore } from './employee-info.store';

function calendarDay(day: Temporal.PlainDate | null): NgbDateStruct | null {
	return day && { year: day.year, month: day.month, day: day.day };
}

/** A new employee: nothing filled in, active. */
const NEW_EMPLOYEE: EmployeeDraft = {
	pesel: '',
	name: '',
	surname: '',
	phoneNr: '',
	accountNr: '',
	address: { city: '', street: '', houseNr: '', flatNr: '', postcode: '' },
	employmentDate: null,
	dismissalDate: null,
	active: 'true',
	workstationId: null,
	salary: null,
	restaurantId: null,
};

/** The loaded employee as the form holds it; an employee without the flag counts as active. */
function draftOf(employee: EmployeeInfo): EmployeeDraft {
	return {
		pesel: employee.pesel,
		name: employee.shortInfo.name,
		surname: employee.shortInfo.surname,
		phoneNr: employee.phoneNr,
		accountNr: employee.accountNr,
		address: employee.address,
		employmentDate: calendarDay(employee.employmentDate),
		dismissalDate: calendarDay(employee.dismissalDate),
		active: employee.active === false ? 'false' : 'true',
		workstationId: employee.shortInfo.workstationId,
		salary: employee.salary,
		restaurantId: employee.restaurantInfo.restaurantId,
	};
}

@Component({
	selector: 'app-employee-info',
	templateUrl: './employee-info.component.html',
	providers: [EmployeeInfoStore],
	imports: [
		BusyDirective,
		TranslatePipe,
		FaIconComponent,
		FormRoot,
		EmployeePersonalComponent,
		EmployeeJobComponent,
		EmployeeScheduleComponent,
	],
})
export class EmployeeInfoComponent {
	protected readonly store = inject(EmployeeInfoStore);
	protected readonly hasVisibleErrors = hasVisibleErrors;

	public readonly restaurants = input.required<RestaurantShortInfo[]>();
	public readonly workstations = input.required<WorkstationListView[]>();
	public readonly employeeId = input.required<number>();
	public readonly closeEmployeeDetails = output<void>();
	public readonly saved = output<void>();
	protected faUserCircle = faUserCircle;
	protected faXmark = faXmark;

	private readonly draft = signal<EmployeeDraft>(NEW_EMPLOYEE);
	protected readonly employeeForm = form(
		this.draft,
		(path) => {
			disabled(path, { when: () => !this.store.isNew() && this.store.employee() === null });
			requiredMatching(path.pesel, RegexPattern.PERSON_ID, {
				required: 'employees.personal.pesel.required',
				invalid: 'employees.personal.pesel.invalid',
			});
			personId(path.pesel, 'employees.personal.pesel.checksum');
			requiredMatching(path.name, RegexPattern.NAME, {
				required: 'employees.personal.name.required',
				invalid: 'employees.personal.name.invalid',
				tooLong: { max: 32, message: 'employees.personal.name.tooLong' },
			});
			requiredMatching(path.surname, RegexPattern.NAME, {
				required: 'employees.personal.surname.required',
				invalid: 'employees.personal.surname.invalid',
			});
			requiredMatching(path.phoneNr, RegexPattern.PHONE, {
				required: 'employees.personal.phoneNumber.required',
				invalid: 'employees.personal.phoneNumber.invalid',
			});
			requiredMatching(path.accountNr, RegexPattern.ACCOUNT_NR, {
				required: 'employees.personal.accountNr.required',
				invalid: 'employees.personal.accountNr.invalid',
			});
			apply(path.address, addressSchema);
			required(path.employmentDate, { message: 'employees.job.employmentDate.required' });
			required(path.workstationId, { message: 'employees.job.workstation.required' });
			required(path.salary, { message: 'employees.job.salary.required' });
			min(path.salary, 1, { message: 'employees.job.salary.notPositive' });
			required(path.restaurantId, { message: 'employees.job.restaurant.required' });
		},
		{
			submission: {
				action: async (field) => {
					const isNew = this.store.isNew();

					if (await this.store.save(field().value())) {
						field().reset(isNew ? NEW_EMPLOYEE : undefined);
						this.saved.emit();

						return undefined;
					}

					return serverErrors(
						this.store.errors(),
						{
							pesel: field.pesel,
							name: field.name,
							surname: field.surname,
							phoneNr: field.phoneNr,
							accountNr: field.accountNr,
							'address.city': field.address.city,
							'address.street': field.address.street,
							'address.houseNr': field.address.houseNr,
							'address.flatNr': field.address.flatNr,
							'address.postcode': field.address.postcode,
							employmentDate: field.employmentDate,
							dismissalDate: field.dismissalDate,
							salary: field.salary,
							workstationId: field.workstationId,
							restaurantId: field.restaurantId,
						},
						field,
					);
				},
				onInvalid: (field) => field().errorSummary()[0]?.fieldTree().focusBoundControl(),
			},
		},
	);

	constructor() {
		this.store.show(this.employeeId);
		this.fillFormWithLoadedEmployee();
		this.emptyFormForNewEmployee();
	}

	protected closeComponent(): void {
		this.closeEmployeeDetails.emit();
	}

	private fillFormWithLoadedEmployee(): void {
		effect(() => {
			const employee = this.store.employee();

			if (employee) {
				untracked(() => this.employeeForm().reset(draftOf(employee)));
			}
		});
	}

	private emptyFormForNewEmployee(): void {
		effect(() => {
			if (this.store.isNew()) {
				untracked(() => this.employeeForm().reset(NEW_EMPLOYEE));
			}
		});
	}
}
