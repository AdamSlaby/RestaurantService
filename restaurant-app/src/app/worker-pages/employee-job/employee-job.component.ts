import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FieldTree, FormField } from '@angular/forms/signals';

import { NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap';

import { FormFieldSelectDirective } from '../../directive/form-field-select.directive';
import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { WorkstationListView } from '../../model/workstation/workstation-list-view';
import { CalendarToggleComponent } from '../../shared/calendar-toggle/calendar-toggle.component';
import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { EmployeeDraft } from '../employee-info/employee-info.store';

/** The employee's job fields (dates, workstation, salary, restaurant), bound to the parent's form. */
@Component({
	selector: 'app-employee-job',
	templateUrl: './employee-job.component.html',
	styleUrls: ['./employee-job.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [
		FieldErrorsComponent,
		CalendarToggleComponent,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		NgbInputDatepicker,
	],
})
export class EmployeeJobComponent {
	public readonly employee = input.required<FieldTree<EmployeeDraft>>();
	public readonly restaurants = input.required<RestaurantShortInfo[]>();
	public readonly workstations = input.required<WorkstationListView[]>();
}
