import { MissingTranslationHandler, MissingTranslationHandlerParams } from '@ngx-translate/core';

/** The key whose text is shown for a key no language file has. */
const UNKNOWN_MESSAGE_KEY = 'shared.unknownMessage';

/**
 * Called only when neither the current nor the fallback language has a key, such as an unknown key
 * from the backend: shows the unknown message instead of the raw key (the key itself while that message is missing too).
 */
export class UnknownKeyHandler implements MissingTranslationHandler {
	public handle({ key, translateService }: MissingTranslationHandlerParams): string {
		return translateService.hasTranslationKey(UNKNOWN_MESSAGE_KEY)
			? String(translateService.instant(UNKNOWN_MESSAGE_KEY))
			: key;
	}
}
