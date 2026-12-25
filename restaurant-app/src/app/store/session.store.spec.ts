import { TestBed } from '@angular/core/testing';

import { of, throwError } from 'rxjs';

import { anOwnProfile } from '../../testing/builders/own-profile';
import { aSession, StoredSession } from '../../testing/builders/session';
import { contentsOf } from '../../testing/storage';
import { OwnProfile } from '../model/own-profile';
import { EmployeeService } from '../service/employee.service';
import { SessionStore } from './session.store';

const getOwnProfile = vi.fn<EmployeeService['getOwnProfile']>();

function backendSays(profile: OwnProfile): void {
	getOwnProfile.mockReturnValue(of(profile));
}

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
		getOwnProfile.mockReset();
		TestBed.configureTestingModule({ providers: [{ provide: EmployeeService, useValue: { getOwnProfile } }] });
	});

	afterEach(() => localStorage.clear());

	describe('when created', () => {
		it('restores the session stored by an earlier page', () => {
			store(aSession({ role: 'admin', fullName: 'Anna Nowak', employeeId: '7' }));

			const session = TestBed.inject(SessionStore);

			expect([session.role(), session.fullName(), session.employeeId()]).toEqual(['admin', 'Anna Nowak', '7']);
		});

		it('removes the tokens an earlier version of the app stored', () => {
			localStorage.setItem('accessToken', 'token-1');
			localStorage.setItem('refreshToken', 'token-2');

			TestBed.inject(SessionStore);

			expect(contentsOf(localStorage)).toEqual({});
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

	describe('confirm', () => {
		it('stores the employee the backend names, ids as text, and shows them their own restaurant', async () => {
			const session = TestBed.inject(SessionStore);

			backendSays(anOwnProfile({ role: 'waiter', restaurantId: 2, employeeId: 5 }));

			expect(await session.confirm()).toBe(true);
			expect(contentsOf(localStorage)).toEqual({
				role: 'waiter',
				fullName: 'Jan Kowalski',
				restaurantId: '2',
				employeeId: '5',
			});
			expect([session.isLoggedIn(), session.role(), session.chosenRestaurant()]).toEqual([true, 'waiter', '2']);
		});

		it('keeps the restaurant the same admin chose before a reload', async () => {
			store(aSession({ role: 'admin', employeeId: '5', restaurantId: 'null' }));

			const session = TestBed.inject(SessionStore);

			backendSays(anOwnProfile({ role: 'admin', restaurantId: 2, employeeId: 5 }));
			await session.confirm();

			expect(session.chosenRestaurant()).toBeNull();
		});

		it('gives a manager moved to another restaurant that one', async () => {
			store(aSession({ role: 'manager', employeeId: '5', restaurantId: '1' }));

			const session = TestBed.inject(SessionStore);

			backendSays(anOwnProfile({ role: 'manager', restaurantId: 2, employeeId: 5 }));
			await session.confirm();

			expect(session.chosenRestaurant()).toBe('2');
		});

		it("replaces another employee's stored name, role and restaurant", async () => {
			store(aSession({ role: 'admin', fullName: 'Anna Nowak', employeeId: '7', restaurantId: '4' }));

			const session = TestBed.inject(SessionStore);

			backendSays(anOwnProfile({ role: 'waiter', restaurantId: 2, employeeId: 5 }));
			await session.confirm();

			expect([session.role(), session.fullName(), session.chosenRestaurant()]).toEqual([
				'waiter',
				'Jan Kowalski',
				'2',
			]);
		});

		it('ends a stored session the backend does not know any more', async () => {
			store(aSession());

			const session = TestBed.inject(SessionStore);

			getOwnProfile.mockReturnValue(throwError(() => new Error('401')));

			expect(await session.confirm()).toBe(false);
			expect(contentsOf(localStorage)).toEqual({});
		});

		it('asks the backend once, and again after the session ended', async () => {
			const session = TestBed.inject(SessionStore);

			backendSays(anOwnProfile());
			await session.confirm();
			await session.confirm();

			expect(getOwnProfile).toHaveBeenCalledTimes(1);

			session.end();
			await session.confirm();

			expect(getOwnProfile).toHaveBeenCalledTimes(2);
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

			expect([session.isLoggedIn(), session.role()]).toEqual([false, null]);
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

			changedInOtherTab('employeeId', '2');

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
				new StorageEvent('storage', { key: 'employeeId', newValue: null, storageArea: sessionStorage }),
			);

			expect(session.isLoggedIn()).toBe(true);
		});
	});
});
