import { UntypedFormControl, ValidationErrors } from '@angular/forms';

import { notBlankValidator } from './not-blank-validator';

describe('notBlankValidator', () => {
	const validate = (value: unknown): ValidationErrors | null => notBlankValidator(new UntypedFormControl(value));
	const REQUIRED = { required: true };

	const accepted: [string, string][] = [
		['jkowalski', 'a word'],
		['a', 'a single character'],
		[' jkowalski ', 'text with spaces around it, which is left as it is'],
		['Jan Kowalski', 'text with a space inside'],
	];

	accepted.forEach(([value, description]) => {
		it(`accepts ${JSON.stringify(value)}, ${description}`, () => {
			const result = validate(value);

			expect(result).toBeNull();
		});
	});

	const rejected: [unknown, string][] = [
		['', 'an empty value'],
		[' ', 'a single space'],
		['   ', 'several spaces'],
		['\t\n', 'a tab and a line break'],
		[' ', 'a non-breaking space'],
		[null, 'a missing value'],
		[undefined, 'an undefined value'],
	];

	rejected.forEach(([value, description]) => {
		it(`rejects ${JSON.stringify(value)}, ${description}`, () => {
			const result = validate(value);

			expect(result).toEqual(REQUIRED);
		});
	});
});
