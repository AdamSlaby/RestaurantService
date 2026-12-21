import { schema } from '@angular/forms/signals';

import { Address } from '../model/address';
import { RegexPattern } from '../model/regex-pattern';
import { requiredMatching } from './rules';

/** The rules and messages of an address, as every form with one shows them. */
export const addressSchema = schema<Address>((address) => {
	requiredMatching(address.city, RegexPattern.CITY, {
		required: 'Miasto jest wymagane',
		invalid: 'Miasto jest nieprawidłowe',
	});
	requiredMatching(address.street, RegexPattern.STREET, {
		required: 'Nazwa ulicy jest wymagana',
		invalid: 'Nazwa ulicy jest nieprawidłowa',
	});
	requiredMatching(address.houseNr, RegexPattern.HOUSE_NR, {
		required: 'Numer domu jest wymagany',
		invalid: 'Numer domu jest nieprawidłowy',
	});
	requiredMatching(address.flatNr, RegexPattern.FLAT_NR, {
		required: 'Numer mieszkania jest wymagany',
		invalid: 'Numer mieszkania jest nieprawidłowy',
	});
	requiredMatching(address.postcode, RegexPattern.POSTCODE, {
		required: 'Kod pocztowy jest wymagany',
		invalid: 'Kod pocztowy jest nieprawidłowy',
	});
});
