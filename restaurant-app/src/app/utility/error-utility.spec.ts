import { HttpErrorResponse } from '@angular/common/http';

import { ErrorUtility } from './error-utility';

function anErrorResponse(status: number, body: unknown): HttpErrorResponse {
	return new HttpErrorResponse({ status, error: body });
}

describe('ErrorUtility', () => {
	describe('isRejection', () => {
		const cases: [string, unknown, boolean][] = [
			['a 400', anErrorResponse(400, null), true],
			['a 404', anErrorResponse(404, null), true],
			['a 499', anErrorResponse(499, null), true],
			['a 500', anErrorResponse(500, null), false],
			['a network error (status 0)', anErrorResponse(0, null), false],
			['an error that is not an HTTP response', new Error('400'), false],
		];

		cases.forEach(([description, error, expected]) => {
			it(`answers ${expected} for ${description}`, () => {
				const result = ErrorUtility.isRejection(error);

				expect(result).toBe(expected);
			});
		});
	});

	describe('fieldErrors', () => {
		it("returns the backend's message for each field of a refusal", () => {
			const error = anErrorResponse(400, { email: 'Podany email jest za długi', name: 'Imię jest wymagane' });

			const result = ErrorUtility.fieldErrors(error);

			expect([...result]).toEqual([
				['email', 'Podany email jest za długi'],
				['name', 'Imię jest wymagane'],
			]);
		});

		it('renames the fields the form calls differently and keeps the others', () => {
			const error = anErrorResponse(400, { phoneNr: 'Numer jest nieprawidłowy', email: 'Email jest zajęty' });

			const result = ErrorUtility.fieldErrors(error, { phoneNr: 'phoneNumber' });

			expect([...result]).toEqual([
				['phoneNumber', 'Numer jest nieprawidłowy'],
				['email', 'Email jest zajęty'],
			]);
		});

		it('leaves out values that are not messages', () => {
			const error = anErrorResponse(404, { status: 404, error: 'Not Found' });

			const result = ErrorUtility.fieldErrors(error);

			expect([...result]).toEqual([['error', 'Not Found']]);
		});

		const empty: [string, unknown][] = [
			['a server error with a body', anErrorResponse(500, { message: 'Connection refused' })],
			['a network error', anErrorResponse(0, { message: 'Connection refused' })],
			['a refusal without a body', anErrorResponse(400, null)],
			['a refusal with a text body', anErrorResponse(400, 'Bad Request')],
			['a refusal with a list as its body', anErrorResponse(400, ['Bad Request'])],
			['an error that is not an HTTP response', new Error('Bad Request')],
		];

		empty.forEach(([description, error]) => {
			it(`returns no messages for ${description}`, () => {
				const result = ErrorUtility.fieldErrors(error);

				expect([...result]).toEqual([]);
			});
		});
	});

	describe('reason', () => {
		it("returns the backend's first message for a refusal", () => {
			const error = anErrorResponse(400, { orderId: 'Zamówienie zostało już zrealizowane', order: 'Inny powód' });

			const result = ErrorUtility.reason(error, 'Nie udało się zrealizować zamówienia.');

			expect(result).toBe('Zamówienie zostało już zrealizowane');
		});

		it('returns the fallback for a server error, whatever its body says', () => {
			const error = anErrorResponse(500, {
				timestamp: '2026-12-18T10:00:00.000+00:00',
				message: 'Connection refused',
			});

			const result = ErrorUtility.reason(error, 'Nie udało się zrealizować zamówienia.');

			expect(result).toBe('Nie udało się zrealizować zamówienia.');
		});

		it('returns the fallback for a refusal without a message', () => {
			const error = anErrorResponse(404, null);

			const result = ErrorUtility.reason(error, 'Nie udało się zrealizować zamówienia.');

			expect(result).toBe('Nie udało się zrealizować zamówienia.');
		});
	});
});
