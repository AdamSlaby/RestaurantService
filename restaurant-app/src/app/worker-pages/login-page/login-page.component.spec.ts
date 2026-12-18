import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aLoginResponse } from '../../../testing/builders/login-response';
import { answerDashboard } from '../../../testing/dashboard';
import { FakeBackend } from '../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { contentsOf } from '../../../testing/storage';
import { LoginResponse } from '../../model/login-response';

type User = ReturnType<typeof userEvent.setup>;

const LOGIN = '/employee/login';

/** Accepts the login and answers the dashboard that opens after it. */
function acceptingTheLogin(backend: FakeBackend, response: LoginResponse = aLoginResponse()): void {
	backend.on('POST', LOGIN).reply(200, response);
	answerDashboard(backend, String(response.restaurantId));
}

async function submitLoginForm(user: User, username: string, password: string): Promise<void> {
	await user.type(screen.getByPlaceholderText('Nazwa użytkownika'), username);
	await user.type(screen.getByPlaceholderText('Hasło'), password);
	await user.click(screen.getByRole('button', { name: 'Zaloguj się' }));
}

describe('Login page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('shows the required-username message and sends nothing when the username is empty', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/login');

		await user.type(screen.getByPlaceholderText('Hasło'), 'tajne-haslo');
		await user.click(screen.getByRole('button', { name: 'Zaloguj się' }));

		expect(screen.queryByText('Nazwa użytkownika jest wymagana')).toBeInTheDocument();
		expect(backend.requests('POST', LOGIN)).toEqual([]);
	});

	it('shows the required-password message and sends nothing when the password is empty', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/login');

		await user.type(screen.getByPlaceholderText('Nazwa użytkownika'), 'jkowalski');
		await user.click(screen.getByRole('button', { name: 'Zaloguj się' }));

		expect(screen.queryByText('Hasło jest wymagane')).toBeInTheDocument();
		expect(backend.requests('POST', LOGIN)).toEqual([]);
	});

	it('sends the entered username and password to the backend', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/login');

		acceptingTheLogin(backend);

		await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
		await backend.settled();

		const bodies = backend.requests('POST', LOGIN).map((request) => request.body);

		expect(bodies).toEqual([{ username: 'jkowalski', password: 'tajne-haslo' }]);
	});

	it('stores the session the backend returns after a successful login', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/login');

		acceptingTheLogin(
			backend,
			aLoginResponse({
				accessToken: 'access-1',
				refreshToken: 'refresh-1',
				fullName: 'Jan Kowalski',
				role: 'manager',
				restaurantId: 3,
				employeeId: 12,
			}),
		);

		await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
		await backend.settled();

		expect(contentsOf(localStorage)).toEqual({
			accessToken: 'access-1',
			refreshToken: 'refresh-1',
			fullName: 'Jan Kowalski',
			role: 'manager',
			restaurantId: '3',
			employeeId: '12',
		});
	});

	it('opens the dashboard after a successful login', async () => {
		const user = userEvent.setup();
		const { backend, url } = await renderApp('/login');

		acceptingTheLogin(backend);

		await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
		await backend.settled();

		expect(url()).toBe('/admin');
	});

	it('shows its own invalid-credentials message when the backend rejects the credentials, whatever the backend says', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/login');

		backend.on('POST', LOGIN).reply(401, { password: 'Invalid user credentials' });

		await submitLoginForm(user, 'jkowalski', 'zle-haslo');
		await backend.settled();

		expect(screen.queryByText('Hasło lub nazwa użytkownika są nieprawidłowe')).toBeInTheDocument();
	});

	it('shows the general message when the login fails on the server without an error body', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/login');

		backend.on('POST', LOGIN).reply(502, null);

		await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
		await backend.settled();

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
	});

	it('stays on the login page when the backend rejects the credentials', async () => {
		const user = userEvent.setup();
		const { backend, url } = await renderApp('/login');

		backend.on('POST', LOGIN).reply(401, { password: 'Hasło lub nazwa użytkownika są nieprawidłowe' });

		await submitLoginForm(user, 'jkowalski', 'zle-haslo');
		await backend.settled();

		expect(url()).toBe('/login');
	});

	it('shows the required-username message and sends nothing when the username is only spaces', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/login');

		await submitLoginForm(user, '   ', 'tajne-haslo');

		expect(screen.queryByText('Nazwa użytkownika jest wymagana')).toBeInTheDocument();
		expect(backend.requests('POST', LOGIN)).toEqual([]);
	});
});
