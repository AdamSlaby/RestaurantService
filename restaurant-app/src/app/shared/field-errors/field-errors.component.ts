import { Component, input } from '@angular/core';
import { ReadonlyFieldState } from '@angular/forms/signals';

import { MessageTextPipe } from '../../i18n/message-text.pipe';

/** A field's messages, shown once the field is touched and invalid. */
@Component({
	selector: 'app-field-errors',
	templateUrl: './field-errors.component.html',
	styleUrls: ['./field-errors.component.scss'],
	imports: [MessageTextPipe],
})
export class FieldErrorsComponent {
	public readonly state = input.required<ReadonlyFieldState<unknown>>();
}
