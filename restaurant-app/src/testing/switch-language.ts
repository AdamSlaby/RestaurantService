import { screen } from '@testing-library/angular';
import { UserEvent } from '@testing-library/user-event';

import { FakeBackend } from './fake-backend';

/** Switches the worker pages from Polish to English in the top bar and waits for what they load again. */
export async function switchToEnglish(user: UserEvent, backend: FakeBackend): Promise<void> {
	await user.selectOptions(
		screen.getByRole('combobox', { name: 'Język' }),
		screen.getByRole('option', { name: 'English' }),
	);
	await backend.settled();
}
