import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aRestaurantShortInfo } from './builders/restaurant-short-info';
import { aSession } from './builders/session';
import { FakeBackend } from './fake-backend';

/** An admin's session with Kraków (restaurant 1) chosen in the worker menu. */
export const ADMIN_IN_KRAKOW = aSession({ role: 'admin', restaurantId: '1' });

/** The restaurants the worker menu offers: Kraków (1) and Gdańsk (2). */
export const TWO_RESTAURANTS = [
	aRestaurantShortInfo({ restaurantId: 1, city: 'Kraków', street: 'Floriańska' }),
	aRestaurantShortInfo({ restaurantId: 2, city: 'Gdańsk', street: 'Długa' }),
];

/** Chooses Gdańsk in the worker menu's restaurant list, as an admin does, and waits for the page's answers. */
export async function chooseGdansk(user: ReturnType<typeof userEvent.setup>, backend: FakeBackend): Promise<void> {
	await user.selectOptions(
		screen.getByRole('combobox', { name: 'Restauracja' }),
		screen.getByRole('option', { name: 'Gdańsk, ul. Długa' }),
	);
	await backend.settled();
}
