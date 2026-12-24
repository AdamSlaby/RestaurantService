import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { translationsIn } from '../../testing/translations';
import { LanguageService } from '../i18n/language.service';
import { MoneyPipe } from './money.pipe';

/** A pipe whose language's locale is `locale`. */
function pipeFollowing(locale: WritableSignal<string>): MoneyPipe {
	TestBed.resetTestingModule();
	TestBed.configureTestingModule({ providers: [{ provide: LanguageService, useValue: { locale } }] });

	return TestBed.runInInjectionContext(() => new MoneyPipe());
}

describe('MoneyPipe', () => {
	let pipe: MoneyPipe;

	beforeEach(async () => {
		await translationsIn({});
		pipe = TestBed.runInInjectionContext(() => new MoneyPipe());
	});

	const amounts: [number, string][] = [
		[0, '0,00\u00a0zł'],
		[5, '5,00\u00a0zł'],
		[18.5, '18,50\u00a0zł'],
		[999.999, '1\u00a0000,00\u00a0zł'],
		[1234.5, '1\u00a0234,50\u00a0zł'],
		[1234567, '1\u00a0234\u00a0567,00\u00a0zł'],
		[-3, '-3,00\u00a0zł'],
	];

	amounts.forEach(([amount, text]) => {
		it(`shows ${amount} as "${text.replaceAll('\u00a0', ' ')}"`, () => {
			const result = pipe.transform(amount);

			expect(result).toBe(text);
		});
	});

	it('leaves the decimals off a whole amount in the short format', () => {
		const texts = [pipe.transform(30, 'short'), pipe.transform(30.5, 'short'), pipe.transform(30)];

		expect(texts).toEqual(['30\u00a0zł', '30,50\u00a0zł', '30,00\u00a0zł']);
	});

	it('shows nothing for a missing amount', () => {
		const texts = [pipe.transform(null), pipe.transform(undefined)];

		expect(texts).toEqual(['', '']);
	});

	it('follows the locale of the current language', () => {
		const locale = signal('pl-PL');
		const shown = pipeFollowing(locale);
		const polish = shown.transform(1234.5);

		locale.set('en-GB');

		expect([polish, shown.transform(1234.5)]).toEqual(['1\u00a0234,50\u00a0zł', 'zł\u00a01,234.50']);
	});
});
