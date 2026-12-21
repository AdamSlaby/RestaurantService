import { UntypedFormControl, ValidationErrors } from '@angular/forms';

import { NgbDate } from '@ng-bootstrap/ng-bootstrap';

import { FixedCalendar } from '../../testing/fixed-calendar';
import { minDateValidator } from './min-date-validator';

describe('minDateValidator', () => {
	const today = new NgbDate(2026, 12, 8);
	const calendar = new FixedCalendar(today);
	const validate = (value: unknown): ValidationErrors | null =>
		minDateValidator(calendar)(new UntypedFormControl(value));
	const INVALID = { invalidDate: true };

	const accepted: [NgbDate, string][] = [
		[new NgbDate(2026, 12, 8), 'today'],
		[new NgbDate(2026, 12, 9), 'tomorrow'],
		[new NgbDate(2027, 1, 1), 'a date in the next year'],
	];

	accepted.forEach(([date, description]) => {
		it(`accepts ${description} (${date.year}-${date.month}-${date.day}; today is 2026-12-8)`, () => {
			const result = validate(date);

			expect(result).toBeNull();
		});
	});

	const rejected: [unknown, string][] = [
		[new NgbDate(2026, 12, 7), 'yesterday'],
		[new NgbDate(2026, 11, 30), 'a date in the previous month'],
		[new NgbDate(2025, 12, 31), 'a date in the previous year'],
		[null, 'a missing date'],
	];

	rejected.forEach(([date, description]) => {
		it(`rejects ${description}`, () => {
			const result = validate(date);

			expect(result).toEqual(INVALID);
		});
	});
});
