import { ReadonlyFieldState } from '@angular/forms/signals';

/**
 * Whether any field of the form shows an error: an invalid field shows its errors once it is touched. The summary
 * is read only then: Angular keeps its order, which is wrong when first read before the fields are on the page.
 */
export function hasVisibleErrors(form: ReadonlyFieldState<unknown>): boolean {
	return form.touched() && form.errorSummary().some((error) => error.fieldTree().touched());
}
