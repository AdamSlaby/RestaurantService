import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { translationsIn } from '../../testing/translations';
import { translatedText } from './translated-text';

describe('translatedText', () => {
	it('fills the parameters into the text of the key', async () => {
		await translationsIn({ orders: { question: 'Czy zrealizować zamówienie {{ id }}?' } });

		const text = TestBed.runInInjectionContext(() => translatedText('orders.question', { id: 7 }));

		expect(text()).toBe('Czy zrealizować zamówienie 7?');
	});

	it('follows the signals its key and parameters read', async () => {
		await translationsIn({ day: 'Dzień {{ number }}', month: 'Miesiąc {{ number }}' });

		const key = signal('day');
		const number = signal(1);
		const text = TestBed.runInInjectionContext(() => translatedText(key, () => ({ number: number() })));
		const before = text();

		key.set('month');
		number.set(2);

		expect([before, text()]).toEqual(['Dzień 1', 'Miesiąc 2']);
	});

	it('follows a change of language', async () => {
		const translate = await translationsIn({ title: 'Zamówienia' });
		const text = TestBed.runInInjectionContext(() => translatedText('title'));
		const polish = text();

		translate.setTranslation('en', { title: 'Orders' });
		await new Promise((resolve) => translate.use('en').subscribe(resolve));

		expect([polish, text()]).toEqual(['Zamówienia', 'Orders']);
	});

	it('gives an empty text for an empty key', async () => {
		await translationsIn({});

		const text = TestBed.runInInjectionContext(() => translatedText(''));

		expect(text()).toBe('');
	});
});
