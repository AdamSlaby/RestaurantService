# Shared store

A shared store holds state that several pages read. It is provided in the root injector
and lives in `src/app/store/`. The examples below are the approved shape, written with
made-up names so they do not go stale when the real stores change.

## Persisted state, followed across tabs

A store whose state survives a reload: the initial state is read from `localStorage` by
`withState`'s factory, every method writes storage and state together, and `withHooks`
follows changes made in another tab.

```ts
import { computed } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';

interface PreferencesState {
	language: string | null;
	theme: string | null;
	/** Read through `chosenBranch`, which turns the stored "all branches" forms into null. */
	_branchId: string | null;
}

const STATE_KEYS: (keyof PreferencesState)[] = ['language', 'theme', '_branchId'];

/** The localStorage key of each part of the state. */
const STORAGE_KEYS: Record<keyof PreferencesState, string> = {
	language: 'language',
	theme: 'theme',
	_branchId: 'branchId',
};

function readStorage(): PreferencesState {
	return {
		language: localStorage.getItem(STORAGE_KEYS.language),
		theme: localStorage.getItem(STORAGE_KEYS.theme),
		_branchId: localStorage.getItem(STORAGE_KEYS._branchId),
	};
}

/** The user's preferences, kept in localStorage; the only code that reads or writes those keys. */
export const PreferencesStore = signalStore(
	{ providedIn: 'root' },
	withState(readStorage),
	withComputed(({ language, _branchId }) => ({
		hasLanguage: computed(() => language() !== null),
		chosenBranch: computed(() => {
			const stored = _branchId();

			return stored === null || stored === '' || stored === 'null' ? null : stored;
		}),
	})),
	withMethods((store) => {
		const write = (changes: Partial<PreferencesState>): void => {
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

		return {
			chooseLanguage(language: string): void {
				write({ language });
			},
			chooseBranch(branchId: string | null): void {
				write({ _branchId: String(branchId) });
			},
			clear(): void {
				write(Object.fromEntries(STATE_KEYS.map((key) => [key, null])));
			},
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
				window.addEventListener('storage', followOtherTab);
			},
			onDestroy(): void {
				window.removeEventListener('storage', followOtherTab);
			},
		};
	}),
);
```

What makes it the reference:

- The key list is written out (`STATE_KEYS`) instead of `Object.keys(...) as ...`: no
  type assertion.
- The raw stored id is private (`_branchId`); the app reads only the cleaned
  `chosenBranch`.
- Storage and state never drift apart: one `write` does both.
- The listener added in `onInit` is removed in `onDestroy`.

## Business rules: `withProps` and `withComputed`

Constants of the business go in `withProps`; values derived from state in
`withComputed`. Components only display them.

```ts
interface CartState {
	/** The ordered products by product id. */
	lines: ReadonlyMap<number, CartLine>;
}

export const CartStore = signalStore(
	{ providedIn: 'root' },
	withState<CartState>({ lines: new Map() }),
	withProps(() => ({
		/** Added to every order, in zł. */
		shippingFee: 5,
		/** The lowest price, shipping included, an order can be placed at, in zł. */
		minimumOrder: 30,
	})),
	withComputed(({ lines, shippingFee, minimumOrder }) => {
		const fullPrice = computed(() => [...lines().values()].reduce((sum, line) => sum + line.price, 0) + shippingFee);

		return {
			fullPrice,
			belowMinimum: computed(() => fullPrice() < minimumOrder),
		};
	}),
	withMethods((store) => ({
		/** Every change gives a new map and new line objects, so readers of the signal see it. */
		remove(productId: number): void {
			const lines = new Map(store.lines());

			lines.delete(productId);
			patchState(store, { lines });
		},
	})),
);
```

The template reads the signals once and the props directly:

```html
@let lines = store.lines();
@let fullPrice = store.fullPrice();
@let belowMinimum = store.belowMinimum();

@if (belowMinimum) {
	<p>Minimalna wartość zamówienia to {{ store.minimumOrder }} zł.</p>
}
```

## Its unit spec

A shared store is unit tested like a service with logic (writing-tests skill, unit test
reference), through its public signals and methods. A signal store needs an injection
context, so the spec takes it from `TestBed`:

```ts
it('charges only the shipping fee for an empty cart', () => {
	const cart = TestBed.inject(CartStore);

	expect(cart.fullPrice()).toBe(5);
});
```
