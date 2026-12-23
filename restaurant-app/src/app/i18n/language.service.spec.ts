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
		document.documentElement.lang = 'pl';
	});

	it('starts in Polish when the browser asks only for languages the app has no texts for', () => {
		vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE', 'fr-FR']);

		const language = languageService().language();

		expect(language).toBe('pl');
	});

	it('ignores a remembered language the app has no texts for', () => {
		vi.spyOn(navigator, 'languages', 'get').mockReturnValue([]);
		localStorage.setItem('language', 'xx');

		const language = languageService().language();

		expect(language).toBe('pl');
	});

	it('starts in the first browser language the app has texts for', () => {
		vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE', 'en-US', 'pl-PL']);

		const language = languageService().language();

		expect(language).toBe('en');
	});

	it('starts in the remembered language rather than the browser language', () => {
		vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-GB']);
		localStorage.setItem('language', 'pl');

		const language = languageService().language();

		expect(language).toBe('pl');
	});

	it('loads the texts of the language it starts in and marks the page with it', async () => {
		vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-GB']);

		const service = languageService();

		await firstValueFrom(service.load());

		expect([TestBed.inject(TranslateService).getCurrentLang(), document.documentElement.lang]).toEqual([
			'en',
			'en',
		]);
	});

	it('remembers the chosen language for the next visit', async () => {
		const service = languageService();

		await firstValueFrom(service.use('en'));

		expect(localStorage.getItem('language')).toBe('en');
	});

	it('switches the locale and the language of the page with the language', async () => {
		vi.spyOn(navigator, 'languages', 'get').mockReturnValue([]);

		const service = languageService();

		await firstValueFrom(service.use('en'));

		expect([service.language(), service.locale(), document.documentElement.lang]).toEqual(['en', 'en-GB', 'en']);
	});
});
