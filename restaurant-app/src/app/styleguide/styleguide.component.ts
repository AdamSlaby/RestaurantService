import { Component, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';

import { BusyDirective } from '../directive/busy.directive';
import { CalendarToggleComponent } from '../shared/calendar-toggle/calendar-toggle.component';
import { ConfirmDialogComponent } from '../shared/confirm-dialog/confirm-dialog.component';
import { FieldErrorsComponent } from '../shared/field-errors/field-errors.component';
import { SortableHeaderComponent } from '../shared/sortable-header/sortable-header.component';

/** A development page of the design tokens, the typography roles and the shared components. */
@Component({
	selector: 'app-styleguide',
	templateUrl: './styleguide.component.html',
	styleUrls: ['./styleguide.component.scss'],
	imports: [
		BusyDirective,
		CalendarToggleComponent,
		ConfirmDialogComponent,
		FieldErrorsComponent,
		FormField,
		SortableHeaderComponent,
	],
})
export class StyleguideComponent {
	protected readonly colours = [
		'--color-black',
		'--color-white',
		'--color-grey-900',
		'--color-grey-800',
		'--color-grey-500',
		'--color-grey-100',
		'--color-income',
		'--color-orders',
		'--color-dishes',
		'--color-active',
	];
	protected readonly sizes = [
		'--fs-xs',
		'--fs-sm',
		'--fs-base',
		'--fs-md',
		'--fs-lg',
		'--fs-xl',
		'--fs-2xl',
		'--fs-display',
	];
	protected readonly weights = ['fw-light', 'fw-normal', 'fw-semibold', 'fw-bold'];
	protected readonly radii = ['rounded-1', 'rounded-2', 'rounded-3', 'rounded-pill'];
	protected readonly shadows = ['--shadow-card', '--shadow-panel'];
	protected readonly sampleForm = form(signal({ name: '' }), (path) => {
		required(path.name, { message: 'order.form.name.required' });
	});

	constructor() {
		this.sampleForm.name().markAsTouched();
	}
}
