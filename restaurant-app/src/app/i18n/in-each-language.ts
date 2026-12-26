import { computed, inject, Signal } from '@angular/core';

import { LanguageService } from './language.service';

/** `params`, given again when the language changes too, for lists whose texts the backend sends in the user's language. */
export function inEachLanguage<T>(params: () => T): Signal<T> {
	const { language } = inject(LanguageService);

	return computed(
		() => {
			language();

			return params();
		},
		{ equal: () => false },
	);
}
