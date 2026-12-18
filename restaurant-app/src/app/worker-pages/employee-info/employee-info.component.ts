import { Component, Input, ChangeDetectionStrategy, inject, input, output, viewChild } from '@angular/core';
import { UntypedFormBuilder, NgForm, Validators, ReactiveFormsModule } from '@angular/forms';

import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faUserCircle, faXmark } from '@fortawesome/free-solid-svg-icons';
import { NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

import { Credentials } from '../../model/credentials';
import { Employee } from '../../model/employee/employee';
import { EmployeeInfo } from '../../model/employee/employee-info';
import { RegexPattern } from '../../model/regex-pattern';
import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { WorkstationListView } from '../../model/workstation/workstation-list-view';
import { EmployeeService } from '../../service/employee.service';
import { DateUtility } from '../../utility/date-utility';
import { ErrorUtility } from '../../utility/error-utility';
import { personIdValidator } from '../../validators/pesel-validator';
import { EmployeeJobComponent } from '../employee-job/employee-job.component';
import { EmployeePersonalComponent } from '../employee-personal/employee-personal.component';
import { EmployeeScheduleComponent } from '../employee-schedule/employee-schedule.component';

@Component({
	selector: 'app-employee-info',
	templateUrl: './employee-info.component.html',
	styleUrls: ['./employee-info.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [
		FaIconComponent,
		ReactiveFormsModule,
		EmployeePersonalComponent,
		EmployeeJobComponent,
		EmployeeScheduleComponent,
	],
})
export class EmployeeInfoComponent {
	private fb = inject(UntypedFormBuilder);
	private employeeService = inject(EmployeeService);

	readonly form = viewChild.required<NgForm>('form');
	readonly restaurants = input.required<RestaurantShortInfo[]>();
	readonly workstations = input.required<WorkstationListView[]>();
	@Input() set employeeId(value: number) {
		this._employeeId = value;

		if (value !== -1) {
			this.employeeService.getEmployeeInfo(this._employeeId).subscribe(
				(data) => {
					this.employeeInfo = data;
					this.mapDatesToJsDate();
					this.updateEmployeeForm();
					this.isSuccessful = false;
				},
				() => undefined,
			);
		} else {
			setTimeout(() => {
				this.form().resetForm();
				this.employeeForm.patchValue({ active: true });
			}, 100);
		}
	}
	readonly closeEmployeeDetails = output<void>();
	faUserCircle = faUserCircle;
	faXmark = faXmark;
	_employeeId!: number;
	errors: Map<string, string> = new Map<string, string>();
	loading = false;
	employeeInfo!: EmployeeInfo;
	isSuccessful = false;
	credentials!: Credentials;

	employeeForm = this.fb.group({
		personId: [null, [Validators.required, Validators.pattern(RegexPattern.ID), personIdValidator()]],
		firstName: [null, [Validators.required, Validators.pattern(RegexPattern.NAME)]],
		surname: [null, [Validators.required, Validators.pattern(RegexPattern.SURNAME)]],
		phoneNr: [null, [Validators.required, Validators.pattern(RegexPattern.PHONE)]],
		accountNr: [null, [Validators.required, Validators.pattern(RegexPattern.ACCOUNT_NR)]],
		city: [null, [Validators.required, Validators.pattern(RegexPattern.CITY)]],
		street: [null, [Validators.required, Validators.pattern(RegexPattern.STREET)]],
		houseNr: [null, [Validators.required, Validators.pattern(RegexPattern.HOUSE_NR)]],
		flatNr: [null, [Validators.required, Validators.pattern(RegexPattern.FLAT_NR)]],
		postcode: [null, [Validators.required, Validators.pattern(RegexPattern.POSTCODE)]],
		employmentDate: [null, [Validators.required]],
		dismissalDate: [null],
		active: [null],
		workstation: [null, [Validators.required]],
		salary: [null, [Validators.required, Validators.min(1)]],
		restaurant: [null, [Validators.required]],
	});

	get fe() {
		return this.employeeForm.controls;
	}

	private static utcMidnightOrNull(day: NgbDateStruct | undefined): Date | null {
		return day !== undefined ? DateUtility.utcMidnightOf(day) : null;
	}

	onEmployeeFormSubmit() {
		this.errors.clear();

		const employeeInfo: Employee = {
			name: this.employeeForm.get('firstName')?.value,
			surname: this.employeeForm.get('surname')?.value,
			workstationId: this.employeeForm.get('workstation')?.value,
			pesel: this.employeeForm.get('personId')?.value,
			phoneNr: this.employeeForm.get('phoneNr')?.value,
			salary: this.employeeForm.get('salary')?.value,
			active: this.employeeForm.get('active')?.value,
			accountNr: this.employeeForm.get('accountNr')?.value,
			employmentDate: EmployeeInfoComponent.utcMidnightOrNull(this.employeeForm.get('employmentDate')?.value),
			dismissalDate: this.employeeForm.get('dismissalDate')?.value
				? EmployeeInfoComponent.utcMidnightOrNull(this.employeeForm.get('dismissalDate')?.value)
				: null,
			address: {
				city: this.employeeForm.get('city')?.value,
				street: this.employeeForm.get('street')?.value,
				houseNr: this.employeeForm.get('houseNr')?.value,
				flatNr: this.employeeForm.get('flatNr')?.value,
				postcode: this.employeeForm.get('postcode')?.value,
			},
			restaurantId: this.employeeForm.get('restaurant')?.value,
		};

		this.loading = true;

		if (this.isNewEmployee()) {
			this.employeeService.addEmployee(employeeInfo).subscribe(
				(data) => {
					this.loading = false;
					this.isSuccessful = true;
					this.credentials = data;
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
					this.employeeForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
				},
			);
		} else {
			this.employeeService.updateEmployee(employeeInfo, this._employeeId).subscribe(
				() => {
					this.loading = false;
					this.isSuccessful = true;
				},
				(error) => {
					this.errors = ErrorUtility.fieldErrors(error);
					this.employeeForm.markAsPristine();
					this.loading = false;
					this.isSuccessful = false;
				},
			);
		}
	}

	closeComponent() {
		this.closeEmployeeDetails.emit();
	}

	private updateEmployeeForm() {
		this.employeeForm.patchValue({
			personId: this.employeeInfo?.pesel,
			firstName: this.employeeInfo?.shortInfo?.name,
			surname: this.employeeInfo?.shortInfo?.surname,
			phoneNr: this.employeeInfo?.phoneNr,
			accountNr: this.employeeInfo?.accountNr,
			city: this.employeeInfo?.address?.city,
			street: this.employeeInfo?.address?.street,
			houseNr: this.employeeInfo?.address?.houseNr,
			flatNr: this.employeeInfo?.address?.flatNr,
			postcode: this.employeeInfo?.address?.postcode,
			employmentDate: EmployeeInfoComponent.calendarDay(this.employeeInfo?.employmentDate),
			dismissalDate: EmployeeInfoComponent.calendarDay(this.employeeInfo?.dismissalDate),
			active: this.employeeInfo?.active ?? true,
			workstation: this.employeeInfo?.shortInfo?.workstationId,
			salary: this.employeeInfo?.salary,
			restaurant: this.employeeInfo?.restaurantInfo?.restaurantId,
		});
	}

	private static calendarDay(day: string | null | undefined): NgbDateStruct | null {
		return day ? DateUtility.calendarDayOf(day) : null;
	}

	private mapDatesToJsDate() {
		this.employeeInfo.schedulesInfo.forEach((el) => {
			el.startShift = new Date(el.startShift);
			el.endShift = new Date(el.endShift);
		});
	}

	private isNewEmployee() {
		return this._employeeId === -1;
	}
}
