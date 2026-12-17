import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aSession } from '../../testing/builders/session';
import { answerDashboard } from '../../testing/dashboard';
import { FakeBackend } from '../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../testing/render-app';
import { contentsOf } from '../../testing/storage';

// Any worker page will do. An admin's restaurant page loads the restaurant list
// without a token (navigation) and the restaurant's details with one.
const PAGE = '/admin/restaurant';
const ADMIN = aSession({ role: 'admin', restaurantId: '1' });

function logOutInAnotherTab(): void {
	localStorage.clear();
	window.dispatchEvent(new StorageEvent('storage', { key: null, storageArea: localStorage }));
}

function rejectingTheToken(backend: FakeBackend): void {
	backend.on('GET', '/restaurant/').reply(200, []);
	backend.on('GET', '/restaurant/details/1').reply(401, null);
}

describe('Expired session', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('clears the stored session when a request sent with a token is rejected with 401', async () => {
		await renderApp(PAGE, { session: ADMIN, replies: rejectingTheToken });

		expect(contentsOf(localStorage)).toEqual({});
	});

	it('reloads the login page when a request sent with a token is rejected with 401', async () => {
		const { navigation } = await renderApp(PAGE, { session: ADMIN, replies: rejectingTheToken });

		expect(navigation.pageLoads).toEqual([{ method: 'replace', url: '/login' }]);
	});

	it('reloads the login page when a request is rejected with 401 after another tab ended the session', async () => {
		const user = userEvent.setup();
		const { backend, navigation } = await renderApp('/admin/dashboard', {
			session: aSession({ role: 'manager', restaurantId: '1' }),
			replies: (replies) => answerDashboard(replies, '1'),
		});

		backend.on('GET', '/order/statistic/income').reply(401, null);
		logOutInAnotherTab();

		await user.click(screen.getByRole('button', { name: 'Zaktualizuj: Dzisiejszy dochód' }));
		await backend.settled();

		expect(navigation.pageLoads).toEqual([{ method: 'replace', url: '/login' }]);
	});
});
