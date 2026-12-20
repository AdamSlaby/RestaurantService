import { TestBed } from '@angular/core/testing';

import { aLoginResponse } from '../../testing/builders/login-response';
import { aSession, StoredSession } from '../../testing/builders/session';
import { contentsOf } from '../../testing/storage';
import { SessionStore } from './session.store';

function store(values: Partial<StoredSession>): void {
	Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, value ?? ''));
}

function changedInOtherTab(key: string | null, newValue: string | null): void {
	window.dispatchEvent(new StorageEvent('storage', { key, newValue, storageArea: localStorage }));
}

describe('SessionStore', () => {
	beforeEach(() => {
		localStorage.clear();
		sessionStorage.clear();
	});

	afterEach(() => localStorage.clear());

	describe('when created', () => {
		it('restores the session stored by an earlier page', () => {
			store(aSession({ accessToken: 'token-7', role: 'admin', fullName: 'Anna Nowak', employeeId: '7' }));

			const session = TestBed.inject(SessionStore);

			expect([session.accessToken(), session.role(), session.fullName(), session.employeeId()]).toEqual([
				'token-7',
				'admin',
				'Anna Nowak',
				'7',
			]);
		});

		it('has nobody logged in when nothing is stored', () => {
			const session = TestBed.inject(SessionStore);

			expect(session.isLoggedIn()).toBe(false);
		});
	});

	describe('chosenRestaurant', () => {
		it('gives the stored restaurant', () => {
			store(aSession({ restaurantId: '3' }));

			const session = TestBed.inject(SessionStore);

			expect(session.chosenRestaurant()).toBe('3');
		});

		const allRestaurants: [string, Partial<StoredSession>][] = [
			['"null" (Wszystkie)', { restaurantId: 'null' }],
			['an empty text', { restaurantId: '' }],
			['nothing stored', {}],
		];

		allRestaurants.forEach(([name, stored]) => {
			it(`gives null for ${name}`, () => {
				store(stored);

				const session = TestBed.inject(SessionStore);

				expect(session.chosenRestaurant()).toBeNull();
			});
		});
	});

	describe('workerRestaurant', () => {
		it("gives the logged-in worker's chosen restaurant", () => {
			store(aSession({ restaurantId: '3' }));

			const session = TestBed.inject(SessionStore);

			expect(session.workerRestaurant()).toEqual({ id: '3' });
		});

		it('gives all restaurants for an admin who chose "Wszystkie"', () => {
			store(aSession({ role: 'admin', restaurantId: 'null' }));

			const session = TestBed.inject(SessionStore);

			expect(session.workerRestaurant()).toEqual({ id: null });
		});

		it('gives nothing once the session ends', () => {
			store(aSession({ restaurantId: '3' }));

			const session = TestBed.inject(SessionStore);

			session.end();

			expect(session.workerRestaurant()).toBeNull();
		});
	});

	describe('start', () => {
		it('stores the session the backend returned after login, ids as text', () => {
			const session = TestBed.inject(SessionStore);

			session.start(aLoginResponse({ accessToken: 'token-1', role: 'waiter', restaurantId: 2, employeeId: 5 }));

			expect(contentsOf(localStorage)).toEqual({
				accessToken: 'token-1',
				refreshToken: 'refresh-token',
				role: 'waiter',
				fullName: 'Jan Kowalski',
				restaurantId: '2',
				employeeId: '5',
			});
		});

		it('logs the employee in at once', () => {
			const session = TestBed.inject(SessionStore);

			session.start(aLoginResponse({ role: 'waiter', restaurantId: 2 }));

			expect([session.isLoggedIn(), session.role(), session.chosenRestaurant()]).toEqual([true, 'waiter', '2']);
		});
	});

	describe('chooseRestaurant', () => {
		it('stores the chosen restaurant and shows it at once', () => {
			store(aSession({ restaurantId: '1' }));

			const session = TestBed.inject(SessionStore);

			session.chooseRestaurant('2');

			expect([localStorage.getItem('restaurantId'), session.chosenRestaurant()]).toEqual(['2', '2']);
		});

		it('stores all restaurants ("Wszystkie") as "null"', () => {
			store(aSession({ restaurantId: '1' }));

			const session = TestBed.inject(SessionStore);

			session.chooseRestaurant(null);

			expect([localStorage.getItem('restaurantId'), session.chosenRestaurant()]).toEqual(['null', null]);
		});
	});

	describe('end', () => {
		it('removes the stored session', () => {
			store(aSession());

			const session = TestBed.inject(SessionStore);

			session.end();

			expect(contentsOf(localStorage)).toEqual({});
		});

		it('logs the employee out at once', () => {
			store(aSession());

			const session = TestBed.inject(SessionStore);

			session.end();

			expect([session.isLoggedIn(), session.role(), session.refreshToken()]).toEqual([false, null, null]);
		});

		it('leaves what other code stored', () => {
			store(aSession());
			localStorage.setItem('other', 'kept');

			const session = TestBed.inject(SessionStore);

			session.end();

			expect(contentsOf(localStorage)).toEqual({ other: 'kept' });
		});
	});

	describe('changes made in another tab', () => {
		it('follows a restaurant chosen in another tab', () => {
			store(aSession({ restaurantId: '1' }));

			const session = TestBed.inject(SessionStore);

			changedInOtherTab('restaurantId', '4');

			expect(session.chosenRestaurant()).toBe('4');
		});

		it('follows a login in another tab', () => {
			const session = TestBed.inject(SessionStore);

			changedInOtherTab('accessToken', 'token-2');

			expect(session.isLoggedIn()).toBe(true);
		});

		it('follows another tab that cleared the storage', () => {
			store(aSession());

			const session = TestBed.inject(SessionStore);

			changedInOtherTab(null, null);

			expect([session.isLoggedIn(), session.fullName()]).toEqual([false, null]);
		});

		it('ignores changes to the tab-only session storage', () => {
			store(aSession());

			const session = TestBed.inject(SessionStore);

			window.dispatchEvent(
				new StorageEvent('storage', { key: 'accessToken', newValue: null, storageArea: sessionStorage }),
			);

			expect(session.isLoggedIn()).toBe(true);
		});
	});
});
