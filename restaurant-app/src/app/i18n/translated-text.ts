import { computed, Signal } from '@angular/core';

import { InterpolationParameters, translate } from '@ngx-translate/core';

/**
 * The text of `key` in the current language as a string signal, for text built in TypeScript; key and parameters
 * may be functions of other signals. It follows a language change, like the `translate` pipe. Call it in an
 * injection context.
 */
export function translatedText(
	key: string | (() => string),
	params?: InterpolationParameters | (() => InterpolationParameters | undefined),
): Signal<string> {
	const text = translate(key, params);

	return computed(() => String(text()));
}
