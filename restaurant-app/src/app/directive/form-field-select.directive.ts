import { Directive, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR, SelectControlValueAccessor } from '@angular/forms';

/**
 * Lets a native select bound with signal forms' `[formField]` keep `[ngValue]` options, so a field
 * holds the option's number, boolean, null or object instead of its text. `[formField]` uses a value
 * accessor it finds on the element, and the options register with the select through this one.
 */
@Directive({
	// eslint-disable-next-line @angular-eslint/directive-selector -- it must match the [formField] binding of signal forms
	selector: 'select[formField]:not([multiple])',
	providers: [
		{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => FormFieldSelectDirective), multi: true },
		{ provide: SelectControlValueAccessor, useExisting: forwardRef(() => FormFieldSelectDirective) },
	],
})
export class FormFieldSelectDirective extends SelectControlValueAccessor {}
