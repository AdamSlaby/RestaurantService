import { inject, Pipe, PipeTransform } from '@angular/core';

import { numberFormat } from '../i18n/formats';
import { LanguageService } from '../i18n/language.service';

/**
 * An amount in złoty with two decimals, in the current language's format. Groups of thousands are always
 * separated, also in four-digit amounts, as the app showed them before. Impure, so a language change shows;
 * the last text is kept while amount and language stay the same.
 */
@Pipe({ name: 'money', pure: false })
export class MoneyPipe implements PipeTransform {
	private readonly locale = inject(LanguageService).locale;
	private last: { value: number | null | undefined; locale: string; text: string } | null = null;

	public transform(value: number | null | undefined): string {
		const locale = this.locale();

		let last = this.last;

		if (last === null || last.value !== value || last.locale !== locale) {
			const text =
				value === null || value === undefined
					? ''
					: numberFormat(locale, {
							style: 'currency',
							currency: 'PLN',
							currencyDisplay: 'narrowSymbol',
							minimumFractionDigits: 2,
							maximumFractionDigits: 2,
							useGrouping: 'always',
						}).format(value);

			last = { value, locale, text };
			this.last = last;
		}

		return last.text;
	}
}
