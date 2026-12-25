import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, SchemaFn, SchemaPath } from '@angular/forms/signals';

import { NgbDate, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';

import { FixedCalendar } from '../../testing/fixed-calendar';
import { RegexPattern } from '../model/regex-pattern';
import { notBeforeToday, notBlank, notLongerThan, personId, requiredMatching } from './rules';

interface ShownError {
	kind: string;
	message: string | undefined;
}

/** The errors a one-field form shows for `value` under `rules`. */
function errorsOf<T>(value: T, rules: SchemaFn<T>): ShownError[] {
	const field = TestBed.runInInjectionContext(() => form(signal(value), rules));

	return field()
		.errors()
		.map((error) => ({ kind: error.kind, message: error.message }));
}

describe('requiredMatching', () => {
	const MESSAGES = { required: 'Imię jest wymagane', invalid: 'Imię jest nieprawidłowe' };
	const rules = (path: SchemaPath<string>): void => requiredMatching(path, RegexPattern.NAME, MESSAGES);

	it('accepts text that matches the pattern', () => {
		const errors = errorsOf('Anna', rules);

		expect(errors).toEqual([]);
	});

	it('reports an empty field with the required message only', () => {
		const errors = errorsOf('', rules);

		expect(errors).toEqual([{ kind: 'required', message: 'Imię jest wymagane' }]);
	});

	it('reports text that does not match with the invalid message', () => {
		const errors = errorsOf('A', rules);

		expect(errors).toEqual([{ kind: 'pattern', message: 'Imię jest nieprawidłowe' }]);
	});
});

describe('requiredMatching with letters of any language', () => {
	const MESSAGES = { required: 'Pole jest wymagane', invalid: 'Pole jest nieprawidłowe' };
	const accepted: [string, string, string[]][] = [
		['a name', RegexPattern.NAME, ['Łucja', 'Zoë', 'Анна', 'Νίκος', 'Zoe\u0308', 'Jo', 'Anna-Maria', 'Jan Paweł']],
		['a surname', RegexPattern.NAME, ['Müller', 'Nowak-Müller', 'Іваненко', "O'Brien", 'O’Brien', 'van der Berg']],
		['a city', RegexPattern.CITY, ['Łódź', 'Київ', 'Nowy Sącz', 'Bielsko-Biała', 'St. Gallen']],
		['a street', RegexPattern.STREET, ['10 Lutego', 'Św. Jana', 'Al. 3-go Maja', 'Hauptstraße', "Rue de l'Église"]],
	];
	const refused: [string, string, string[]][] = [
		['a name', RegexPattern.NAME, ['J', 'J4n', 'Jan!', 'Jan  Paweł']],
		['a surname', RegexPattern.NAME, ['Nowak-', 'Now4k', 'Abcdefghijklmnopqr-Abcdefghijklmno']],
		['a city', RegexPattern.CITY, ['Ay', 'Kr4ków', 'Kraków ', 'Bielsko--Biała']],
		['a street', RegexPattern.STREET, ['Długa!', 'Długa & Krótka', 'Długa, 5', 'Długa/5']],
	];
	const messagesOf = (regex: string, values: string[]): (string | undefined)[] =>
		values.map((value) => errorsOf(value, (path) => requiredMatching(path, regex, MESSAGES))[0]?.message);

	accepted.forEach(([field, regex, values]) => {
		it(`accepts ${values.join(', ')} as ${field}`, () => {
			const messages = messagesOf(regex, values);

			expect(messages).toEqual(values.map(() => undefined));
		});
	});

	refused.forEach(([field, regex, values]) => {
		it(`refuses ${values.join('; ')} as ${field}`, () => {
			const messages = messagesOf(regex, values);

			expect(messages).toEqual(values.map(() => 'Pole jest nieprawidłowe'));
		});
	});
});

describe('requiredMatching with a length cap', () => {
	const MESSAGES = {
		required: 'Imię jest wymagane',
		invalid: 'Imię jest nieprawidłowe',
		tooLong: { max: 32, message: 'Imię jest za długie' },
	};
	const rules = (path: SchemaPath<string>): void => requiredMatching(path, RegexPattern.NAME, MESSAGES);

	it('accepts text of exactly the cap', () => {
		const errors = errorsOf('a'.repeat(32), rules);

		expect(errors).toEqual([]);
	});

	it('reports text over the cap with the too-long message only', () => {
		const errors = errorsOf('a'.repeat(33), rules);

		expect(errors).toEqual([{ kind: 'maxLength', message: 'Imię jest za długie' }]);
	});

	it('still reports text under the cap that does not match with the invalid message', () => {
		const errors = errorsOf('A', rules);

		expect(errors).toEqual([{ kind: 'pattern', message: 'Imię jest nieprawidłowe' }]);
	});
});

describe('notLongerThan', () => {
	const rules = (path: SchemaPath<string>): void => notLongerThan(path, 5, 'Temat jest za długi');

	const accepted: [string, string][] = [
		['an empty field', ''],
		['text of exactly the cap', 'abcde'],
	];

	accepted.forEach(([description, value]) => {
		it(`accepts ${description}`, () => {
			const errors = errorsOf(value, rules);

			expect(errors).toEqual([]);
		});
	});

	it('reports text one character over the cap', () => {
		const errors = errorsOf('abcdef', rules);

		expect(errors).toEqual([{ kind: 'maxLength', message: 'Temat jest za długi' }]);
	});

	it('sets no length limit on the field, so the browser does not cut the text', () => {
		const field = TestBed.runInInjectionContext(() => form(signal('abc'), rules));

		expect(field().maxLength?.()).toBe(undefined);
	});
});

describe('notBlank', () => {
	const rules = (path: SchemaPath<string>): void => notBlank(path, 'Login jest wymagany');

	it('accepts text with something besides spaces', () => {
		const errors = errorsOf(' anowak ', rules);

		expect(errors).toEqual([]);
	});

	const blank: [string, string][] = [
		['an empty field', ''],
		['spaces only', '   '],
		['a tab and a line break', '\t\n'],
	];

	blank.forEach(([description, value]) => {
		it(`reports ${description} as required`, () => {
			const errors = errorsOf(value, rules);

			expect(errors).toEqual([{ kind: 'required', message: 'Login jest wymagany' }]);
		});
	});

	it('marks the field as required', () => {
		const field = TestBed.runInInjectionContext(() => form(signal('anowak'), rules));

		expect(field().required()).toBe(true);
	});
});

describe('personId', () => {
	const rules = (path: SchemaPath<string>): void => personId(path, 'PESEL jest nieprawidłowy');

	const accepted: [string, string][] = [
		['44051401359', 'a valid PESEL'],
		['02070803628', 'a valid PESEL with a leading zero'],
		['85031210020', 'a valid PESEL whose check digit is 0'],
	];

	accepted.forEach(([pesel, description]) => {
		it(`accepts ${pesel}, ${description}`, () => {
			const errors = errorsOf(pesel, rules);

			expect(errors).toEqual([]);
		});
	});

	const rejected: [string, string][] = [
		['44051401358', 'a PESEL with a wrong check digit'],
		['4405140135', 'a PESEL one digit too short'],
		['440514013591', 'a valid PESEL followed by an extra digit'],
		['440514X1359', 'a PESEL with a letter in place of a digit'],
		['', 'an empty value'],
	];

	rejected.forEach(([pesel, description]) => {
		it(`rejects ${JSON.stringify(pesel)}, ${description}`, () => {
			const errors = errorsOf(pesel, rules);

			expect(errors).toEqual([{ kind: 'personId', message: 'PESEL jest nieprawidłowy' }]);
		});
	});
});

describe('notBeforeToday', () => {
	const calendar = new FixedCalendar(new NgbDate(2026, 12, 8));
	const rules = (path: SchemaPath<NgbDateStruct | null>): void =>
		notBeforeToday(path, calendar, 'Data nie może być wcześniejsza niż dzisiejsza');

	const accepted: [NgbDate, string][] = [
		[new NgbDate(2026, 12, 8), 'today'],
		[new NgbDate(2026, 12, 9), 'tomorrow'],
		[new NgbDate(2027, 1, 1), 'a date in the next year'],
	];

	accepted.forEach(([date, description]) => {
		it(`accepts ${description} (${date.year}-${date.month}-${date.day}; today is 2026-12-8)`, () => {
			const errors = errorsOf<NgbDateStruct | null>(date, rules);

			expect(errors).toEqual([]);
		});
	});

	const rejected: [NgbDate | null, string][] = [
		[new NgbDate(2026, 12, 7), 'yesterday'],
		[new NgbDate(2026, 11, 30), 'a date in the previous month'],
		[new NgbDate(2025, 12, 31), 'a date in the previous year'],
		[null, 'a missing date'],
	];

	rejected.forEach(([date, description]) => {
		it(`rejects ${description}`, () => {
			const errors = errorsOf<NgbDateStruct | null>(date, rules);

			expect(errors).toEqual([{ kind: 'minDate', message: 'Data nie może być wcześniejsza niż dzisiejsza' }]);
		});
	});
});
