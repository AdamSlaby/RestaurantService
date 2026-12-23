import { FieldTree, ValidationError } from '@angular/forms/signals';

/**
 * The backend's field errors (field name → message, as the stores keep them) as signal-form errors,
 * each on the field `fields` names for it; an error of a field `fields` does not name goes on `form`.
 */
export function serverErrors(
	errors: ReadonlyMap<string, string>,
	fields: Readonly<Record<string, FieldTree<unknown>>>,
	form: FieldTree<unknown>,
): ValidationError.WithOptionalFieldTree[] {
	return [...errors].map(([field, message]) => ({ kind: 'server', message, fieldTree: fields[field] ?? form }));
}
