import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { ControlContainer, FormGroupDirective, ReactiveFormsModule } from '@angular/forms';

import { NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap';

import { RestaurantShortInfo } from '../../model/restaurant/restaurant-short-info';
import { WorkstationListView } from '../../model/workstation/workstation-list-view';

/** The employee's job fields (dates, workstation, salary, restaurant), bound to the parent's form group. */
@Component({
	selector: 'app-employee-job',
	templateUrl: './employee-job.component.html',
	styleUrls: ['./employee-job.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [ReactiveFormsModule, NgbInputDatepicker],
	viewProviders: [{ provide: ControlContainer, useExisting: FormGroupDirective }],
})
export class EmployeeJobComponent {
	protected readonly form = inject(FormGroupDirective);

	public readonly restaurants = input.required<RestaurantShortInfo[]>();
	public readonly workstations = input.required<WorkstationListView[]>();
	public readonly errors = input.required<Map<string, string>>();

	protected get fe() {
		return this.form.form.controls;
	}
}
