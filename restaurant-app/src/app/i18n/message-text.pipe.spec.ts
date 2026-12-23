import { TestBed } from '@angular/core/testing';

import { translationsIn } from '../../testing/translations';
import { MessageTextPipe } from './message-text.pipe';

describe('MessageTextPipe', () => {
	it('shows the text of a message that is a key, in the current language', async () => {
		const translate = await translationsIn({ contact: { emailRequired: 'Email jest wymagany' } });
		const pipe = TestBed.runInInjectionContext(() => new MessageTextPipe());
		const message = { kind: 'required', message: 'contact.emailRequired' };
		const polish = pipe.transform(message);

		translate.setTranslation('en', { contact: { emailRequired: 'Email is required' } });
		await new Promise((resolve) => translate.use('en').subscribe(resolve));

		const english = pipe.transform(message);

		expect([polish, english]).toEqual(['Email jest wymagany', 'Email is required']);
	});

	it('shows a message that is not a key as it is', async () => {
		await translationsIn({});

		const pipe = TestBed.runInInjectionContext(() => new MessageTextPipe());

		const text = pipe.transform({ kind: 'server', message: 'Email jest już zajęty' });

		expect(text).toBe('Email jest już zajęty');
	});

	it('shows the text of a key given as plain text, as a store keeps it', async () => {
		await translationsIn({ dashboard: { completionFailed: 'Nie udało się zrealizować zamówienia.' } });

		const pipe = TestBed.runInInjectionContext(() => new MessageTextPipe());

		const text = pipe.transform('dashboard.completionFailed');

		expect(text).toBe('Nie udało się zrealizować zamówienia.');
	});

	it('shows nothing for a missing message', async () => {
		await translationsIn({});

		const pipe = TestBed.runInInjectionContext(() => new MessageTextPipe());

		const texts = [pipe.transform(undefined), pipe.transform(null)];

		expect(texts).toEqual(['', '']);
	});
});
