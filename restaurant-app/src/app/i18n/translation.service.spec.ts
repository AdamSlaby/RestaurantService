import { TestBed } from '@angular/core/testing';

import { provideTranslateService, TranslateLoader, TranslateService, TranslationObject } from '@ngx-translate/core';
import { firstValueFrom, of } from 'rxjs';

import { TranslationService } from './translation.service';

const POLISH = {
	shared: { unknownMessage: 'Wystąpił nieoczekiwany błąd.', otherFallback: 'Inny komunikat.' },
	order: { notFound: 'Nie znaleziono zamówienia {{ id }}.' },
};

async function translationService(texts: TranslationObject = POLISH): Promise<TranslationService> {
	TestBed.configureTestingModule({
		providers: [
			provideTranslateService({
				fallbackLang: 'pl',
				loader: (): TranslateLoader => ({ getTranslation: () => of(texts) }),
			}),
		],
	});
	await firstValueFrom(TestBed.inject(TranslateService).use('pl'));

	return TestBed.inject(TranslationService);
}

describe('TranslationService', () => {
	it('knows a key the language file has', async () => {
		const service = await translationService();

		expect([service.has('order.notFound'), service.has('order.missing')]).toEqual([true, false]);
	});

	it("shows a known key's text with its parameters", async () => {
		const service = await translationService();

		const text = service.translate('order.notFound', { id: 7 })();

		expect(text).toBe('Nie znaleziono zamówienia 7.');
	});

	it('shows the unknown message for a key no language file has', async () => {
		const service = await translationService();

		const text = service.translate('order.missing')();

		expect(text).toBe('Wystąpił nieoczekiwany błąd.');
	});

	it("shows the caller's fallback for a key no language file has", async () => {
		const service = await translationService();

		const text = service.translate('order.missing', undefined, 'shared.otherFallback')();

		expect(text).toBe('Inny komunikat.');
	});

	it('follows texts that arrive after the text was asked for', async () => {
		const service = await translationService({ shared: { unknownMessage: 'Wystąpił nieoczekiwany błąd.' } });
		const text = service.translate('order.late');

		TestBed.inject(TranslateService).setTranslation('pl', { order: { late: 'Spóźniony tekst.' } }, true);

		expect(text()).toBe('Spóźniony tekst.');
	});
});
