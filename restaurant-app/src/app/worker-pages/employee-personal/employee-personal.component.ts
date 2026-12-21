import { Component, ChangeDetectionStrategy, inject, input } from '@angular/core';
import { ControlContainer, FormGroupDirective, ReactiveFormsModule } from '@angular/forms';

/** The employee's personal data and home address fields, bound to the parent's form group. */
@Component({
	selector: 'app-employee-personal',
	templateUrl: './employee-personal.component.html',
	styleUrls: ['./employee-personal.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [ReactiveFormsModule],
	viewProviders: [{ provide: ControlContainer, useExisting: FormGroupDirective }],
})
export class EmployeePersonalComponent {
	protected readonly form = inject(FormGroupDirective);

	public readonly errors = input.required<Map<string, string>>();

	protected get fe() {
		return this.form.form.controls;
	}
}
