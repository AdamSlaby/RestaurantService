import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { apply, form } from '@angular/forms/signals';

import { polishText } from '../../testing/translations';
import { Address } from '../model/address';
import { addressSchema } from './address-schema';

const VALID: Address = { city: 'Kraków', street: 'Floriańska', houseNr: '12', flatNr: '3', postcode: '31-019' };

/** The messages the address schema shows for `address`, by field. */
function messagesOf(address: Address): Record<string, string[]> {
	const fields = TestBed.runInInjectionContext(() =>
		form(signal({ address }), (path) => apply(path.address, addressSchema)),
	).address;
	const names: (keyof Address)[] = ['city', 'street', 'houseNr', 'flatNr', 'postcode'];

	return Object.fromEntries(
		names.map((name) => [
			name,
			fields[name]()
				.errors()
				.map((error) => polishText(error.message ?? '')),
		]),
	);
}

const NONE = { city: [], street: [], houseNr: [], flatNr: [], postcode: [] };

describe('addressSchema', () => {
	it('accepts a complete address', () => {
		const messages = messagesOf(VALID);

		expect(messages).toEqual(NONE);
	});

	it('names every missing field', () => {
		const messages = messagesOf({ city: '', street: '', houseNr: '', flatNr: '', postcode: '' });

		expect(messages).toEqual({
			city: ['Miasto jest wymagane'],
			street: ['Nazwa ulicy jest wymagana'],
			houseNr: ['Numer domu jest wymagany'],
			flatNr: ['Numer mieszkania jest wymagany'],
			postcode: ['Kod pocztowy jest wymagany'],
		});
	});

	const invalid: [keyof Address, string, string][] = [
		['city', 'Kraków 2', 'Miasto jest nieprawidłowe'],
		['street', 'Dł', 'Nazwa ulicy jest nieprawidłowa'],
		['houseNr', '0', 'Numer domu jest nieprawidłowy'],
		['flatNr', '0', 'Numer mieszkania jest nieprawidłowy'],
		['postcode', '31019', 'Kod pocztowy jest nieprawidłowy'],
	];

	invalid.forEach(([field, value, message]) => {
		it(`shows "${message}" for ${field} "${value}"`, () => {
			const messages = messagesOf({ ...VALID, [field]: value });

			expect(messages).toEqual({ ...NONE, [field]: [message] });
		});
	});
});
