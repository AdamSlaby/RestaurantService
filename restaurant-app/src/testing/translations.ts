import { TestBed } from '@angular/core/testing';

import {
	provideMissingTranslationHandler,
	provideTranslateService,
	TranslateLoader,
	TranslateService,
	TranslationObject,
} from '@ngx-translate/core';
import { firstValueFrom, of } from 'rxjs';

import { UnknownKeyHandler } from '../app/i18n/unknown-key.handler';
import polishTexts from '../assets/i18n/pl.json';

/** Sets up translations as the app does, with `polish` as the loaded and fallback language, for a Polish browser with no stored choice. */
export async function translationsIn(polish: TranslationObject): Promise<TranslateService> {
	localStorage.removeItem('language');
	vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['pl']);
	TestBed.configureTestingModule({
		providers: [
			provideTranslateService({
				fallbackLang: 'pl',
				missingTranslationHandler: provideMissingTranslationHandler(UnknownKeyHandler),
				loader: (): TranslateLoader => ({ getTranslation: () => of(polish) }),
			}),
		],
	});

	const translate = TestBed.inject(TranslateService);

	await firstValueFrom(translate.use('pl'));

	return translate;
}

/** The Polish text of a message key, as the app shows it; a message that is no key comes back as it is. */
export function polishText(message: string): string {
	let text: unknown = polishTexts;

	for (const part of message.split('.')) {
		text = text && typeof text === 'object' ? Object.getOwnPropertyDescriptor(text, part)?.value : undefined;
	}

	return typeof text === 'string' ? text : message;
}
