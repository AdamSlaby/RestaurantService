import { AbstractControl, ValidationErrors, Validators } from '@angular/forms';

/**
 * Like `Validators.required`, but text made only of whitespace counts as empty too,
 * as the backend's `@NotBlank` sees it. Reports the same `required` error.
 */
export function notBlankValidator(control: AbstractControl): ValidationErrors | null {
	const value = control.value;

	if (typeof value === 'string' && value.trim() === '') {
		return { required: true };
	}

	return Validators.required(control);
}
