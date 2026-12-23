import { schema } from '@angular/forms/signals';

import { Address } from '../model/address';
import { RegexPattern } from '../model/regex-pattern';
import { requiredMatching } from './rules';

/** The rules and messages of an address, as every form with one shows them. */
export const addressSchema = schema<Address>((address) => {
	requiredMatching(address.city, RegexPattern.CITY, {
		required: 'shared.address.city.required',
		invalid: 'shared.address.city.invalid',
	});
	requiredMatching(address.street, RegexPattern.STREET, {
		required: 'shared.address.street.required',
		invalid: 'shared.address.street.invalid',
	});
	requiredMatching(address.houseNr, RegexPattern.HOUSE_NR, {
		required: 'shared.address.houseNr.required',
		invalid: 'shared.address.houseNr.invalid',
	});
	requiredMatching(address.flatNr, RegexPattern.FLAT_NR, {
		required: 'shared.address.flatNr.required',
		invalid: 'shared.address.flatNr.invalid',
	});
	requiredMatching(address.postcode, RegexPattern.POSTCODE, {
		required: 'shared.address.postcode.required',
		invalid: 'shared.address.postcode.invalid',
	});
});
