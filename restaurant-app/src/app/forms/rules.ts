import { metadata, pattern, required, REQUIRED, SchemaPath, validate } from '@angular/forms/signals';

import { NgbCalendar, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

/** The two messages of a field that must be filled in and match a pattern. */
export interface RequiredMatchingMessages {
	required: string;
	invalid: string;
}

const PERSON_ID_WEIGHTS = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3];

/** Whether the text is a PESEL number: eleven digits whose last one is the checksum of the others. */
function isPersonId(value: string): boolean {
	if (!/^\d{11}$/.test(value)) {
		return false;
	}

	const digits = [...value].map(Number);
	const sum = PERSON_ID_WEIGHTS.reduce((total, weight, index) => total + weight * digits[index], 0) % 10;

	return digits[10] === (10 - sum) % 10;
}

/** The field must be filled in and match `regex`, each with its own message. */
export function requiredMatching(path: SchemaPath<string>, regex: string, messages: RequiredMatchingMessages): void {
	required(path, { message: messages.required });
	pattern(path, new RegExp(regex), { message: messages.invalid });
}

/** The field must hold text with something besides spaces in it, as the backend's `@NotBlank` sees it, and is marked required. */
export function notBlank(path: SchemaPath<string>, message: string): void {
	metadata(path, REQUIRED, () => true);
	validate(path, ({ value }) => (value().trim() === '' ? { kind: 'required', message } : undefined));
}

/** The field must hold a valid PESEL number; an empty field counts as invalid too. */
export function personId(path: SchemaPath<string>, message: string): void {
	validate(path, ({ value }) => (isPersonId(value()) ? undefined : { kind: 'personId', message }));
}

/** The day must be today or later, by ng-bootstrap's calendar; an empty day counts as too early too. */
export function notBeforeToday(path: SchemaPath<NgbDateStruct | null>, calendar: NgbCalendar, message: string): void {
	validate(path, ({ value }) => {
		const day = value();

		return day && !calendar.getToday().after(day) ? undefined : { kind: 'minDate', message };
	});
}
