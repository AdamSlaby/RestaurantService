import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { FakeBackend } from './fake-backend';

type User = ReturnType<typeof userEvent.setup>;

/** "Today" in the reservation tests: bookings are possible from 11 December 2026 on. */
export const TODAY = { year: 2026, month: 12, day: 10 };

/** The available-hours request for a day of December 2026, as the page sends it. */
export function hoursPath(day: number, people: number): string {
	return `/restaurant/reservation/hours?date=2026-12-${day}&people=${people}&restaurant=1`;
}

/** Chooses 2 people, 15 December 2026 and 17:00 (table 3) on the date step. */
export async function chooseTwoPeopleOn15DecemberAt17(user: User, backend: FakeBackend): Promise<void> {
	backend.on('GET', hoursPath(15, 2)).reply(200, [{ hour: '2026-12-15T17:00:00', tables: [3] }]);
	await user.click(screen.getByRole('button', { name: '2' }));
	await user.click(screen.getByRole('gridcell', { name: 'wtorek, 15 grudnia 2026' }));
	await backend.settled();
	await user.click(screen.getByRole('button', { name: '17:00' }));
	await backend.settled();
}
