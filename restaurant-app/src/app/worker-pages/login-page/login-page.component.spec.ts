import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';

const FAILED = 'Logowanie nie powiodło się. Spróbuj ponownie.';

describe('Login page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("opens Keycloak's login page through the gateway", async () => {
		const user = userEvent.setup();
		const { navigation } = await renderApp('/login');

		await user.click(screen.getByRole('button', { name: 'Zaloguj się' }));

		expect(navigation.pageLoads).toEqual([{ method: 'assign', url: '/api/oauth2/authorization/keycloak' }]);
	});

	it('leaves only when the button is pressed, so a login that keeps failing does not go round in circles', async () => {
		const { navigation } = await renderApp('/login?failed=true');

		expect(navigation.pageLoads).toEqual([]);
	});

	it('says that the login failed when Keycloak or the gateway sent the employee back', async () => {
		await renderApp('/login?failed=true');

		expect(screen.getByRole('alert')).toHaveTextContent(FAILED);
	});

	it('shows no failure to someone who has not tried yet', async () => {
		await renderApp('/login');

		expect(screen.queryByText(FAILED)).not.toBeInTheDocument();
	});
});
