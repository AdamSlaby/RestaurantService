import { TestBed } from '@angular/core/testing';

import { provideTranslateService, TranslateLoader, TranslateService } from '@ngx-translate/core';
import { firstValueFrom, of } from 'rxjs';

import { LanguageService } from './language.service';

function languageService(): LanguageService {
	TestBed.configureTestingModule({
		providers: [provideTranslateService({ loader: (): TranslateLoader => ({ getTranslation: () => of({}) }) })],
	});

	return TestBed.inject(LanguageService);
}

describe('LanguageService', () => {
	beforeEach(() => localStorage.clear());

	afterEach(() => {
		localStorage.clear();
		vi.restoreAllMocks();
	});

	it('starts in Polish when the browser asks only for languages the app has no texts for', () => {
		vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE', 'en-GB']);

		const language = languageService().language();

		expect(language).toBe('pl');
	});

	it('ignores a remembered language the app has no texts for', () => {
		vi.spyOn(navigator, 'languages', 'get').mockReturnValue([]);
		localStorage.setItem('language', 'xx');

		const language = languageService().language();

		expect(language).toBe('pl');
	});

	it('loads the texts of the language it starts in', async () => {
		const service = languageService();

		await firstValueFrom(service.load());

		expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('pl');
	});

	it('remembers the chosen language for the next visit', async () => {
		const service = languageService();

		await firstValueFrom(service.use('pl'));

		expect(localStorage.getItem('language')).toBe('pl');
	});
});
