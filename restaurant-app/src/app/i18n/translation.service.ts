import { computed, inject, Service, Signal } from '@angular/core';

import { InterpolationParameters, TranslateService } from '@ngx-translate/core';

/** The key shown when a key from outside the app has no text in any language file. */
const UNKNOWN_MESSAGE_KEY = 'shared.unknownMessage';

/** Texts for keys the app gets from outside, such as the backend's messages, which may name a key no file has. */
@Service()
export class TranslationService {
	private readonly translateService = inject(TranslateService);

	/** Whether the current or the fallback language has a text for `key`. */
	public has(key: string): boolean {
		return this.translateService.hasTranslationKey(key);
	}

	/**
	 * The text of `key` in the current language, following language changes;
	 * the text of `fallbackKey` when no language file has `key`.
	 */
	public translate(key: string, params?: InterpolationParameters, fallbackKey = UNKNOWN_MESSAGE_KEY): Signal<string> {
		const translation = this.translateService.translate(() => (this.has(key) ? key : fallbackKey), params);

		return computed(() => String(translation()));
	}
}
