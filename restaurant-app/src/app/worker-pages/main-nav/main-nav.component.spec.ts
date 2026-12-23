import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { answerDashboard } from '../../../testing/dashboard';
import { expectNoUnansweredRequests, renderApp, RenderedApp } from '../../../testing/render-app';
import { contentsOf } from '../../../testing/storage';

const ADMIN_MENU = [
	'Panel główny',
	'Restauracja',
	'Zamówienia',
	'Rezerwacje',
	'Pracownicy',
	'Faktury',
	'Zaopatrzenie',
	'Aktualności',
	'Menu',
	'Statystyki',
];

const MANAGER_MENU = [
	'Panel główny',
	'Zamówienia',
	'Rezerwacje',
	'Pracownicy',
	'Faktury',
	'Zaopatrzenie',
	'Statystyki',
];
const WAITER_MENU = ['Panel główny', 'Zamówienia'];

/** Menu items shown, in the order of ADMIN_MENU (the full menu). */
function menuItems(): string[] {
	return ADMIN_MENU.filter((name) => screen.queryAllByRole('link', { name }).length > 0);
}

async function openDashboardAs(
	role: string,
	restaurantId = '1',
	path = '/admin/dashboard',
	viewportWidth?: number,
): Promise<RenderedApp> {
	return renderApp(path, {
		viewportWidth,
		session: aSession({
			role,
			restaurantId,
			fullName: 'Jan Kowalski',
			refreshToken: 'refresh-1',
			accessToken: 'access-1',
		}),
		replies: (replies) => answerDashboard(replies, restaurantId),
	});
}

async function openDashboardAsAdmin(): Promise<void> {
	await renderApp('/admin/dashboard', {
		session: aSession({ role: 'admin', restaurantId: 'null', fullName: 'Jan Kowalski' }),
		replies: (backend) => answerDashboard(backend, 'null'),
	});
}

describe('Worker navigation', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('names every menu link, also while the menu shows only icons', async () => {
		await openDashboardAsAdmin();

		const named = ADMIN_MENU.filter((name) => screen.queryAllByRole('link', { name }).length > 0);

		expect(named).toEqual(ADMIN_MENU);
	});

	it('names the logo link after the dashboard it opens', async () => {
		await openDashboardAsAdmin();

		expect(screen.getAllByRole('link', { name: 'Panel główny' }).length).toBe(2);
	});

	it('names the menu toggle after what it does next', async () => {
		const user = userEvent.setup();

		await openDashboardAsAdmin();

		await user.click(screen.getByRole('button', { name: 'Ukryj menu' }));

		expect(screen.queryByRole('button', { name: 'Pokaż menu', expanded: false })).toBeInTheDocument();
	});

	it('labels the restaurant list', async () => {
		await openDashboardAsAdmin();

		expect(screen.queryByRole('combobox', { name: 'Restauracja' })).toBeInTheDocument();
	});

	it('names the account menu after the employee', async () => {
		await openDashboardAsAdmin();

		expect(screen.queryByRole('button', { name: 'Konto: Jan Kowalski' })).toBeInTheDocument();
	});

	it('shows an admin every part of the panel', async () => {
		await openDashboardAs('admin', 'null');

		expect(menuItems()).toEqual(ADMIN_MENU);
	});

	it('shows a manager everything except the restaurant, news and menu settings', async () => {
		await openDashboardAs('manager');

		expect(menuItems()).toEqual(MANAGER_MENU);
	});

	it('shows a waiter only the dashboard and the orders', async () => {
		await openDashboardAs('waiter');

		expect(menuItems()).toEqual(WAITER_MENU);
	});

	it('lets only an admin choose the restaurant', async () => {
		await openDashboardAs('manager');

		expect(screen.queryByRole('link', { name: 'Pracownicy' })).toBeInTheDocument();
		expect(screen.queryByRole('combobox', { name: 'Restauracja' })).not.toBeInTheDocument();
	});

	it('offers an admin each restaurant and all of them together', async () => {
		await openDashboardAs('admin', 'null');

		const options = within(screen.getByRole('combobox', { name: 'Restauracja' }))
			.getAllByRole('option')
			.map((option) => option.textContent?.trim());

		expect(options).toEqual(['Kraków, ul. Floriańska', 'Gdańsk, ul. Długa', 'Wszystkie']);
	});

	it('remembers the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await openDashboardAs('admin', 'null');

		answerDashboard(backend, '2');

		await user.selectOptions(
			screen.getByRole('combobox', { name: 'Restauracja' }),
			screen.getByRole('option', { name: 'Gdańsk, ul. Długa' }),
		);
		await backend.settled();

		expect(localStorage.getItem('restaurantId')).toBe('2');
	});

	it('loads the open page again for the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await openDashboardAs('admin', 'null');

		answerDashboard(backend, '2');

		await user.selectOptions(
			screen.getByRole('combobox', { name: 'Restauracja' }),
			screen.getByRole('option', { name: 'Gdańsk, ul. Długa' }),
		);
		await backend.settled();

		expect([
			backend.requests('GET', '/order/active').length,
			backend.requests('GET', '/order/active?rId=2').length,
		]).toEqual([1, 1]);
	});

	it('shows the title of the page that is open', async () => {
		await openDashboardAs('manager');

		expect(screen.queryByRole('heading', { level: 1, name: 'Panel główny' })).toBeInTheDocument();
	});

	it('shows the dashboard title also at /admin, where the login page sends the employee', async () => {
		await openDashboardAs('manager', '1', '/admin');

		expect(screen.queryByRole('heading', { level: 1, name: 'Panel główny' })).toBeInTheDocument();
	});

	it("shows the employee's name in the wide menu", async () => {
		await openDashboardAs('manager', '1', '/admin/dashboard', 1300);

		expect(screen.getByText('Jan Kowalski')).toBeVisible();
	});

	it("shows only the account icon, not the employee's name, in a narrow window", async () => {
		await openDashboardAs('manager', '1', '/admin/dashboard', 1000);

		expect(screen.getByRole('button', { name: 'Konto: Jan Kowalski' })).toBeVisible();
		expect(screen.getByText('Jan Kowalski')).not.toBeVisible();
	});

	it('logs out with the refresh token and opens the login page', async () => {
		const user = userEvent.setup();
		const { backend, url } = await openDashboardAs('manager');

		backend.on('POST', '/employee/logout').reply(200, null);

		await user.click(screen.getByRole('button', { name: 'Konto: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Wyloguj się' }));
		await backend.settled();

		expect(backend.requests('POST', '/employee/logout').map((request) => request.body)).toEqual([
			{ refreshToken: 'refresh-1' },
		]);
		expect(contentsOf(localStorage)).toEqual({});
		expect(url()).toBe('/login');
	});

	it('ends the session and opens the login page even when the backend cannot log out', async () => {
		const user = userEvent.setup();
		const { backend, url } = await openDashboardAs('manager');

		backend.on('POST', '/employee/logout').reply(500, null);

		await user.click(screen.getByRole('button', { name: 'Konto: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Wyloguj się' }));
		await backend.settled();

		expect(contentsOf(localStorage)).toEqual({});
		expect(url()).toBe('/login');
	});

	it('shows no message when the backend cannot log out, as the session ends anyway', async () => {
		const user = userEvent.setup();
		const { backend, url } = await openDashboardAs('manager');

		backend.on('POST', '/employee/logout').reply(500, aServerError());

		await user.click(screen.getByRole('button', { name: 'Konto: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Wyloguj się' }));
		await backend.settled();

		expect(url()).toBe('/login');
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it('opens the login page when the logout is rejected as an expired session', async () => {
		const user = userEvent.setup();
		const { backend, url } = await openDashboardAs('manager');

		backend.on('POST', '/employee/logout').reply(401, null);

		await user.click(screen.getByRole('button', { name: 'Konto: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Wyloguj się' }));
		await backend.settled();

		expect(url()).toBe('/login');
	});
});
