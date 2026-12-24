import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { anOpeningHour } from '../../../testing/builders/opening-hour';
import { aRestaurantInfo } from '../../../testing/builders/restaurant-info';
import { aSession } from '../../../testing/builders/session';
import { answerDashboard } from '../../../testing/dashboard';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

function switcher(): HTMLElement {
	return screen.getByRole('combobox', { name: 'Język' });
}

async function choose(user: User, language: string): Promise<void> {
	await user.selectOptions(switcher(), within(switcher()).getByRole('option', { name: language }));
}

/** The test window is narrower than Bootstrap's large breakpoint, so the public header starts collapsed. */
async function openThePublicHeader(user: User): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Nawigacja' }));
}

describe('Language switcher', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('lists the languages, each named in itself, with the current one chosen', async () => {
		const user = userEvent.setup();

		await renderApp('/login');
		await openThePublicHeader(user);

		const options = within(switcher()).getAllByRole<HTMLOptionElement>('option');

		expect(options.map((option) => [option.textContent.trim(), option.selected])).toEqual([
			['Polski', true],
			['English', false],
		]);
	});

	it('shows the page in English once English is chosen', async () => {
		const user = userEvent.setup();

		await renderApp('/login');
		await openThePublicHeader(user);

		await choose(user, 'English');

		expect(screen.getByRole('heading', { name: 'Employee login' })).toBeInTheDocument();
		expect(document.documentElement.lang).toBe('en');
	});

	it('remembers the chosen language for the next visit', async () => {
		const user = userEvent.setup();

		await renderApp('/login');
		await openThePublicHeader(user);

		await choose(user, 'English');

		expect(localStorage.getItem('language')).toBe('en');
	});

	it('opens in the browser language, with its day names', async () => {
		await renderApp('/contact', {
			browserLanguage: 'en',
			replies: (backend) =>
				backend
					.on('GET', '/restaurant/info/1')
					.reply(200, aRestaurantInfo({ openingHours: [anOpeningHour()] })),
		});

		expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
		expect(screen.getAllByText('Monday').length).toBeGreaterThan(0);
	});

	it('switches the worker pages too', async () => {
		const user = userEvent.setup();

		await renderApp('/admin/dashboard', {
			session: aSession({ role: 'manager', restaurantId: '1' }),
			replies: (backend) => answerDashboard(backend, '1'),
		});

		await choose(user, 'English');

		expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
	});
});
