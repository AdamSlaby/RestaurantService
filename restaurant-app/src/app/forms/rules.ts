import { metadata, pattern, required, REQUIRED, SchemaPath, validate } from '@angular/forms/signals';

import { NgbCalendar, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

/** A length cap with the message shown above it. */
interface LengthCap {
	max: number;
	message: string;
}

/** The messages of a field that must be filled in and match a pattern, and its length cap if it has one. */
export interface RequiredMatchingMessages {
	required: string;
	invalid: string;
	tooLong?: LengthCap;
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

/**
 * The field must be filled in and match `regex` (read with the `u` flag), each with its own message; with `tooLong`, text over the cap
 * gets only the too-long message, not the invalid one too.
 */
export function requiredMatching(path: SchemaPath<string>, regex: string, messages: RequiredMatchingMessages): void {
	const cap = messages.tooLong;

	required(path, { message: messages.required });
	pattern(path, new RegExp(regex, 'u'), {
		message: messages.invalid,
		when: ({ value }) => cap === undefined || value().length <= cap.max,
	});

	if (cap) {
		notLongerThan(path, cap.max, cap.message);
	}
}

/**
 * The text may have at most `max` characters, else the field shows `message`; unlike `maxLength()`, it sets no
 * `maxlength` attribute, so the browser never cuts what the user types or pastes.
 */
export function notLongerThan(path: SchemaPath<string>, max: number, message: string): void {
	validate(path, ({ value }) => (value().length > max ? { kind: 'maxLength', message } : undefined));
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
