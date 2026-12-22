import { Component, input } from '@angular/core';
import { ReadonlyFieldState } from '@angular/forms/signals';

/** A field's messages, shown once the field is touched and invalid. */
@Component({
	selector: 'app-field-errors',
	templateUrl: './field-errors.component.html',
	styleUrls: ['./field-errors.component.scss'],
})
export class FieldErrorsComponent {
	public readonly state = input.required<ReadonlyFieldState<unknown>>();
}
