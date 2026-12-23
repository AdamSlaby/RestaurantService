import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';

/** The sessionStorage key of the restaurant the visitor chose. */
const RESTAURANT_KEY = 'restaurantId';

interface VisitorState {
	/** The restaurant the public pages show, as the backend's paths take it; null until one is chosen. */
	restaurantId: string | null;
}

/**
 * The visitor of the public pages: the restaurant they chose, kept in sessionStorage so it survives a
 * reload of this tab only. The only code that reads or writes that key.
 */
export const VisitorStore = signalStore(
	{ providedIn: 'root' },
	withState<VisitorState>(() => ({ restaurantId: sessionStorage.getItem(RESTAURANT_KEY) })),
	withMethods((store) => ({
		chooseRestaurant(restaurantId: number): void {
			const value = String(restaurantId);

			sessionStorage.setItem(RESTAURANT_KEY, value);
			patchState(store, { restaurantId: value });
		},
	})),
);
