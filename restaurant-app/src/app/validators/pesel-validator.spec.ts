import { UntypedFormControl, ValidationErrors } from '@angular/forms';

import { personIdValidator } from './pesel-validator';

describe('personIdValidator (PESEL)', () => {
	const validate = (value: unknown): ValidationErrors | null => personIdValidator()(new UntypedFormControl(value));
	const INVALID = { invalidPersonId: true };

	const accepted: [string, string][] = [
		['44051401359', 'a valid PESEL'],
		['02070803628', 'a valid PESEL with a leading zero'],
		['85031210020', 'a valid PESEL whose check digit is 0'],
	];

	accepted.forEach(([pesel, description]) => {
		it(`accepts ${pesel}, ${description}`, () => {
			const result = validate(pesel);

			expect(result).toBeNull();
		});
	});

	const rejected: [unknown, string][] = [
		['44051401358', 'a PESEL with a wrong check digit'],
		['4405140135', 'a PESEL one digit too short'],
		['440514013591', 'a valid PESEL followed by an extra digit'],
		['440514X1359', 'a PESEL with a letter in place of a digit'],
		['', 'an empty value'],
		[null, 'a missing value'],
	];

	rejected.forEach(([pesel, description]) => {
		it(`rejects ${JSON.stringify(pesel)}, ${description}`, () => {
			const result = validate(pesel);

			expect(result).toEqual(INVALID);
		});
	});
});
