import { translationsIn } from '../../testing/translations';

const POLISH = {
	shared: { unknownMessage: 'Wystąpił nieoczekiwany błąd.' },
	order: { notFound: 'Nie znaleziono zamówienia {{ id }}.' },
};

describe('UnknownKeyHandler', () => {
	it('shows the unknown message for a key no language file has', async () => {
		const translate = await translationsIn(POLISH);

		const text = String(translate.instant('order.fromTheBackend'));

		expect(text).toBe('Wystąpił nieoczekiwany błąd.');
	});

	it("shows the fallback language's text for a key only the current language lacks", async () => {
		const translate = await translationsIn(POLISH);

		translate.setTranslation('en', {});
		await new Promise((resolve) => translate.use('en').subscribe(resolve));

		const text = String(translate.instant('order.notFound', { id: 7 }));

		expect(text).toBe('Nie znaleziono zamówienia 7.');
	});

	it('shows the key itself when even the unknown message is missing', async () => {
		const translate = await translationsIn({});

		const text = String(translate.instant('order.fromTheBackend'));

		expect(text).toBe('order.fromTheBackend');
	});
});
