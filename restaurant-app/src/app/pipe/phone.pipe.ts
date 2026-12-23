import { Pipe, PipeTransform } from '@angular/core';

import { getCountries, parsePhoneNumberWithError } from 'libphonenumber-js';

@Pipe({ name: 'phone' })
export class PhonePipe implements PipeTransform {
	public transform(phoneNr: string, country: string): unknown {
		const countryCode = getCountries().find((code) => code === country);

		if (countryCode === undefined) {
			return phoneNr;
		}

		try {
			return parsePhoneNumberWithError(phoneNr, countryCode).formatNational();
		} catch {
			return phoneNr;
		}
	}
}
