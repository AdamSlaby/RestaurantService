import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { firstValueFrom } from 'rxjs';

import { OwnProfile } from '../model/own-profile';
import { EmployeeService } from '../service/employee.service';

interface StoredSession {
	role: string | null;
	fullName: string | null;
	employeeId: string | null;
	/** Read through `chosenRestaurant`, which turns the stored "all restaurants" forms into null. */
	_restaurantId: string | null;
}

interface SessionState extends StoredSession {
	/** Whether the backend has said since this page was loaded who is signed in; what is stored may be out of date. */
	_confirmed: boolean;
}

/** What a worker page loads its data for: one restaurant, or all of them with `id` null. */
export interface WorkerRestaurant {
	id: string | null;
}

/** The localStorage key of each part of the state. */
const STORAGE_KEYS: Record<keyof StoredSession, string> = {
	role: 'role',
	fullName: 'fullName',
	employeeId: 'employeeId',
	_restaurantId: 'restaurantId',
};

const STATE_KEYS: (keyof StoredSession)[] = ['role', 'fullName', 'employeeId', '_restaurantId'];

/** Tokens that versions before the login through the gateway stored. */
const FORMER_KEYS = ['accessToken', 'refreshToken'];

function readStorage(): SessionState {
	return {
		role: localStorage.getItem(STORAGE_KEYS.role),
		fullName: localStorage.getItem(STORAGE_KEYS.fullName),
		employeeId: localStorage.getItem(STORAGE_KEYS.employeeId),
		_restaurantId: localStorage.getItem(STORAGE_KEYS._restaurantId),
		_confirmed: false,
	};
}

/**
 * Who is signed in and which restaurant they look at, kept in localStorage so it survives a reload and is
 * shared by every tab. The only code that reads or writes those keys. The session itself is a cookie that
 * scripts cannot read, so `confirm()` asks the backend.
 */
export const SessionStore = signalStore(
	{ providedIn: 'root' },
	withState(readStorage),
	withComputed(({ employeeId, _restaurantId }) => {
		const isLoggedIn = computed(() => employeeId() !== null);
		/** The restaurant the worker pages show, or null when an admin sees all restaurants ("Wszystkie"). */
		const chosenRestaurant = computed(() => {
			const stored = _restaurantId();

			return stored === null || stored === '' || stored === 'null' ? null : stored;
		});

		return {
			isLoggedIn,
			chosenRestaurant,
			/**
			 * What a worker page loads its data for: the chosen restaurant (`id` null for all of them),
			 * or null once the session ends, so a page still open while logging out sends nothing.
			 */
			workerRestaurant: computed((): WorkerRestaurant | null =>
				isLoggedIn() ? { id: chosenRestaurant() } : null,
			),
		};
	}),
	withMethods((store, employeeService = inject(EmployeeService)) => {
		const write = (changes: Partial<StoredSession>): void => {
			for (const key of STATE_KEYS.filter((stateKey) => stateKey in changes)) {
				const value = changes[key] ?? null;

				if (value === null) {
					localStorage.removeItem(STORAGE_KEYS[key]);
				} else {
					localStorage.setItem(STORAGE_KEYS[key], value);
				}
			}

			patchState(store, changes);
		};

		const start = (profile: OwnProfile): boolean => {
			const employeeId = profile.employeeId.toString();
			const keepsChoice = profile.role === 'admin' && store.employeeId() === employeeId;

			write({
				role: profile.role,
				fullName: profile.fullName,
				_restaurantId: keepsChoice ? store._restaurantId() : profile.restaurantId.toString(),
				employeeId,
			});
			patchState(store, { _confirmed: true });

			return true;
		};

		const end = (): void => {
			write(Object.fromEntries(STATE_KEYS.map((key) => [key, null])));
			patchState(store, { _confirmed: false });
		};

		return {
			/**
			 * Whether an employee is signed in, as the backend says; asked once for each page load. The restaurant
			 * an admin chose stays; everyone else gets their own, the only one the backend answers them for.
			 */
			confirm(): Promise<boolean> {
				if (store._confirmed() && store.isLoggedIn()) {
					return Promise.resolve(true);
				}

				return firstValueFrom(employeeService.getOwnProfile()).then(start, () => {
					end();

					return false;
				});
			},
			/** Shows the worker pages for one restaurant, or for all of them with null. */
			chooseRestaurant(restaurantId: string | null): void {
				write({ _restaurantId: String(restaurantId) });
			},
			end,
		};
	}),
	withHooks((store) => {
		const followOtherTab = (event: StorageEvent): void => {
			if (event.storageArea !== localStorage) {
				return;
			}

			if (event.key === null) {
				patchState(store, Object.fromEntries(STATE_KEYS.map((key) => [key, null])));

				return;
			}

			const key = STATE_KEYS.find((stateKey) => STORAGE_KEYS[stateKey] === event.key);

			if (key) {
				patchState(store, { [key]: event.newValue });
			}
		};

		return {
			onInit(): void {
				FORMER_KEYS.forEach((key) => localStorage.removeItem(key));
				window.addEventListener('storage', followOtherTab);
			},
			onDestroy(): void {
				window.removeEventListener('storage', followOtherTab);
			},
		};
	}),
);
