import { Component, effect, inject, input, output, untracked, viewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, Validators, ReactiveFormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserCircle, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

import { RegexPattern } from '../../model/regex-pattern';
import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { WorkstationListView } from '../../model/workstation/workstation-list-view';
import { DateUtility } from '../../utility/date-utility';
import { personIdValidator } from '../../validators/pesel-validator';
import { EmployeeJobComponent } from '../employee-job/employee-job.component';
import { EmployeePersonalComponent } from '../employee-personal/employee-personal.component';
import { EmployeeScheduleComponent } from '../employee-schedule/employee-schedule.component';
import { EmployeeInfoStore } from './employee-info.store';

function calendarDay(day: string | null | undefined): NgbDateStruct | null {
	return day ? DateUtility.calendarDayOf(day) : null;
}

@Component({
	selector: 'app-employee-info',
	templateUrl: './employee-info.component.html',
	styleUrls: ['./employee-info.component.scss'],
	providers: [EmployeeInfoStore],
	imports: [
		FaIconComponent,
		ReactiveFormsModule,
		EmployeePersonalComponent,
		EmployeeJobComponent,
		EmployeeScheduleComponent,
	],
})
export class EmployeeInfoComponent {
	protected readonly store = inject(EmployeeInfoStore);
	private fb = inject(FormBuilder);

	protected readonly form = viewChild(FormGroupDirective);
	public readonly restaurants = input.required<RestaurantShortInfo[]>();
	public readonly workstations = input.required<WorkstationListView[]>();
	public readonly employeeId = input.required<number>();
	public readonly closeEmployeeDetails = output<void>();
	protected faUserCircle = faUserCircle;
	protected faXmark = faXmark;

	protected employeeForm = this.fb.group({
		personId: this.fb.nonNullable.control('', [
			Validators.required,
			Validators.pattern(RegexPattern.PERSON_ID),
			personIdValidator(),
		]),
		firstName: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.NAME)]),
		surname: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.SURNAME)]),
		phoneNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.PHONE)]),
		accountNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.ACCOUNT_NR)]),
		city: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.CITY)]),
		street: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.STREET)]),
		houseNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]),
		flatNr: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]),
		postcode: this.fb.nonNullable.control('', [Validators.required, Validators.pattern(RegexPattern.POSTCODE)]),
		employmentDate: this.fb.control<NgbDateStruct | null>(null, [Validators.required]),
		dismissalDate: this.fb.control<NgbDateStruct | null>(null),
		active: this.fb.control<boolean | null>(null),
		workstation: this.fb.control<number | null>(null, [Validators.required]),
		salary: this.fb.control<number | null>(null, [Validators.required, Validators.min(1)]),
		restaurant: this.fb.control<number | null>(null, [Validators.required]),
	});

	constructor() {
		this.store.show(this.employeeId);
		this.fillFormWithLoadedEmployee();
		this.emptyFormForNewEmployee();
	}

	private get fe() {
		return this.employeeForm.controls;
	}

	protected async onEmployeeFormSubmit(): Promise<void> {
		if (!(await this.store.save(this.employeeForm.getRawValue()))) {
			this.employeeForm.markAsPristine();
		}
	}

	protected closeComponent(): void {
		this.closeEmployeeDetails.emit();
	}

	private fillFormWithLoadedEmployee(): void {
		effect(() => {
			const employee = this.store.employee();

			if (employee) {
				untracked(() =>
					this.employeeForm.patchValue({
						personId: employee.pesel,
						firstName: employee.shortInfo.name,
						surname: employee.shortInfo.surname,
						phoneNr: employee.phoneNr,
						accountNr: employee.accountNr,
						city: employee.address.city,
						street: employee.address.street,
						houseNr: employee.address.houseNr,
						flatNr: employee.address.flatNr,
						postcode: employee.address.postcode,
						employmentDate: calendarDay(employee.employmentDate),
						dismissalDate: calendarDay(employee.dismissalDate),
						active: employee.active ?? true,
						workstation: employee.shortInfo.workstationId,
						salary: employee.salary,
						restaurant: employee.restaurantInfo.restaurantId,
					}),
				);
			}
		});
	}

	private emptyFormForNewEmployee(): void {
		effect(() => {
			if (this.store.isNew()) {
				untracked(() => {
					const directive = this.form();

					if (directive?.form) {
						directive.resetForm();
					} else {
						this.employeeForm.reset();
					}

					this.employeeForm.patchValue({ active: true });
				});
			}
		});
	}
}
