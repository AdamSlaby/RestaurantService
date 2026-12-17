import { computed, DestroyRef, inject, Injectable, Signal, signal, WritableSignal } from '@angular/core';

import { LoginResponse } from '../model/login-response';

type StoredKey = 'accessToken' | 'refreshToken' | 'role' | 'fullName' | 'restaurantId' | 'employeeId';

const STORED_KEYS: StoredKey[] = ['accessToken', 'refreshToken', 'role', 'fullName', 'restaurantId', 'employeeId'];

/**
 * The logged-in employee's session, kept in localStorage so it survives a reload and is
 * shared by every tab. The only code that reads or writes those keys.
 */
@Injectable({
	providedIn: 'root',
})
export class SessionService {
	private readonly stored: Record<StoredKey, WritableSignal<string | null>> = {
		accessToken: signal(localStorage.getItem('accessToken')),
		refreshToken: signal(localStorage.getItem('refreshToken')),
		role: signal(localStorage.getItem('role')),
		fullName: signal(localStorage.getItem('fullName')),
		restaurantId: signal(localStorage.getItem('restaurantId')),
		employeeId: signal(localStorage.getItem('employeeId')),
	};

	public readonly accessToken: Signal<string | null> = this.stored.accessToken.asReadonly();
	public readonly refreshToken: Signal<string | null> = this.stored.refreshToken.asReadonly();
	public readonly role: Signal<string | null> = this.stored.role.asReadonly();
	public readonly fullName: Signal<string | null> = this.stored.fullName.asReadonly();
	public readonly employeeId: Signal<string | null> = this.stored.employeeId.asReadonly();
	public readonly isLoggedIn: Signal<boolean> = computed(() => this.stored.accessToken() !== null);

	/** The restaurant the worker pages show, or null when an admin sees all restaurants ("Wszystkie"). */
	public readonly chosenRestaurant: Signal<string | null> = computed(() => {
		const stored = this.stored.restaurantId();

		return stored === null || stored === '' || stored === 'null' ? null : stored;
	});

	public constructor() {
		const onStorage = (event: StorageEvent): void => this.followOtherTab(event);

		window.addEventListener('storage', onStorage);
		inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
	}

	public start(login: LoginResponse): void {
		this.write('accessToken', login.accessToken);
		this.write('refreshToken', login.refreshToken);
		this.write('role', login.role);
		this.write('fullName', login.fullName);
		this.write('restaurantId', login.restaurantId.toString());
		this.write('employeeId', login.employeeId.toString());
	}

	/** Shows the worker pages for one restaurant, or for all of them with null. */
	public chooseRestaurant(restaurantId: string | null): void {
		this.write('restaurantId', String(restaurantId));
	}

	public end(): void {
		STORED_KEYS.forEach((key) => {
			localStorage.removeItem(key);
			this.stored[key].set(null);
		});
	}

	private write(key: StoredKey, value: string): void {
		localStorage.setItem(key, value);
		this.stored[key].set(value);
	}

	private followOtherTab(event: StorageEvent): void {
		if (event.storageArea !== localStorage) {
			return;
		}

		if (event.key === null) {
			STORED_KEYS.forEach((key) => this.stored[key].set(null));

			return;
		}

		const key = STORED_KEYS.find((storedKey) => storedKey === event.key);

		if (key) {
			this.stored[key].set(event.newValue);
		}
	}
}
