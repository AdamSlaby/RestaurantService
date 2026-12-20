import { computed } from '@angular/core';

import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';

interface ReservationDraftState {
	people: number | null;
	/** The chosen moment as a UTC time that carries the restaurant's wall-clock time, as the backend reads it. */
	moment: Date | null;
	tables: number[];
}

const EMPTY_DRAFT: ReservationDraftState = { people: null, moment: null, tables: [] };

/**
 * The reservation the visitor is making, shared by the date step and the customer step.
 * Kept in memory only: it lasts while the app is open and is cleared once the reservation is sent.
 */
export const ReservationDraftStore = signalStore(
	withState<ReservationDraftState>(EMPTY_DRAFT),
	withComputed(({ people, moment }) => ({
		/** Guests and a moment are chosen, so the customer step can be shown. */
		chosen: computed(() => people() !== null && moment() !== null),
	})),
	withMethods((store) => ({
		keep(people: number, moment: Date, tables: number[]): void {
			patchState(store, { people, moment, tables });
		},
		clear(): void {
			patchState(store, EMPTY_DRAFT);
		},
	})),
);
