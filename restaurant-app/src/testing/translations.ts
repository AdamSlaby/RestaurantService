import { TestBed } from '@angular/core/testing';

import { provideTranslateService, TranslateLoader, TranslateService, TranslationObject } from '@ngx-translate/core';
import { firstValueFrom, of } from 'rxjs';

import { UnknownKeyHandler } from '../app/i18n/unknown-key.handler';

/** Sets up translations as the app does, with `polish` as the loaded and fallback language. */
export async function translationsIn(polish: TranslationObject): Promise<TranslateService> {
	TestBed.configureTestingModule({
		providers: [
			provideTranslateService({
				fallbackLang: 'pl',
				missingTranslationHandler: UnknownKeyHandler,
				loader: (): TranslateLoader => ({ getTranslation: () => of(polish) }),
			}),
		],
	});

	const translate = TestBed.inject(TranslateService);

	await firstValueFrom(translate.use('pl'));

	return translate;
}
