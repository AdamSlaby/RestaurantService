import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, required } from '@angular/forms/signals';

import { hasVisibleErrors } from './visible-errors';

function loginForm(): ReturnType<typeof form<{ username: string; password: string }>> {
	return TestBed.runInInjectionContext(() =>
		form(signal({ username: 'anna', password: '' }), (path) => {
			required(path.username, { message: 'Login jest wymagany' });
			required(path.password, { message: 'Hasło jest wymagane' });
		}),
	);
}

describe('hasVisibleErrors', () => {
	it('is false while no field is touched', () => {
		expect(hasVisibleErrors(loginForm()())).toBe(false);
	});

	it('is false while only a valid field is touched', () => {
		const login = loginForm();

		login.username().markAsTouched();

		expect(hasVisibleErrors(login())).toBe(false);
	});

	it('is true once an invalid field is touched', () => {
		const login = loginForm();

		login.password().markAsTouched();

		expect(hasVisibleErrors(login())).toBe(true);
	});
});
