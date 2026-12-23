import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';

import { serverErrors } from './server-errors';

function loginForm(): ReturnType<typeof form<{ username: string; password: string }>> {
	return TestBed.runInInjectionContext(() => form(signal({ username: '', password: '' })));
}

describe('serverErrors', () => {
	it('puts each named field error on its field', () => {
		const login = loginForm();

		const errors = serverErrors(
			new Map([
				['username', 'Login jest zajęty'],
				['password', 'Hasło jest za krótkie'],
			]),
			{ username: login.username, password: login.password },
			login,
		);

		expect(errors).toEqual([
			{ kind: 'server', message: 'Login jest zajęty', fieldTree: login.username },
			{ kind: 'server', message: 'Hasło jest za krótkie', fieldTree: login.password },
		]);
	});

	it('puts an error of a field the form does not name on the whole form', () => {
		const login = loginForm();

		const errors = serverErrors(
			new Map([['restaurantId', 'Restauracja nie istnieje']]),
			{ username: login.username },
			login,
		);

		expect(errors).toEqual([{ kind: 'server', message: 'Restauracja nie istnieje', fieldTree: login }]);
	});

	it('returns no errors when the backend sent none', () => {
		const login = loginForm();

		const errors = serverErrors(new Map(), { username: login.username }, login);

		expect(errors).toEqual([]);
	});
});
