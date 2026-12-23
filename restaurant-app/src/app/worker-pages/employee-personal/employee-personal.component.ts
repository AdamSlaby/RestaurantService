import { Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';

import { TranslatePipe } from '@ngx-translate/core';

import { FieldErrorsComponent } from '../../shared/field-errors/field-errors.component';
import { EmployeeDraft } from '../employee-info/employee-info.store';

/** The employee's personal data and home address fields, bound to the parent's form. */
@Component({
	selector: 'app-employee-personal',
	templateUrl: './employee-personal.component.html',
	styleUrls: ['./employee-personal.component.scss'],
	imports: [TranslatePipe, FieldErrorsComponent, FormField],
})
export class EmployeePersonalComponent {
	public readonly employee = input.required<FieldTree<EmployeeDraft>>();
}
