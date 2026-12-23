import { screen } from '@testing-library/angular';

import { aRestaurantShortInfo } from '../../testing/builders/restaurant-short-info';
import { aSession } from '../../testing/builders/session';
import { expectNoUnansweredRequests, renderApp } from '../../testing/render-app';

const LOAD_FAILED = 'Nie udało się wczytać danych. Spróbuj ponownie później.';

describe('Error messages for failed requests', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('tells the user when a list sent with its filters cannot be loaded', async () => {
		await renderApp('/admin/news', {
			session: aSession({ role: 'admin', restaurantId: 'null' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
				replies.on('POST', '/news/list').reply(500, null);
			},
		});

		expect(screen.getByRole('alert')).toHaveTextContent(LOAD_FAILED);
	});

	it('tells the user when the backend refuses to load data', async () => {
		await renderApp('/', {
			restaurantId: null,
			replies: (replies) => replies.on('GET', '/restaurant/').reply(404, null),
		});

		expect(screen.getByRole('alert')).toHaveTextContent(LOAD_FAILED);
	});

	it('shows no message for an expired session, which opens the login page instead', async () => {
		const { url } = await renderApp('/admin/restaurant', {
			session: aSession({ role: 'admin', restaurantId: '1' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, []);
				replies.on('GET', '/restaurant/details/1').reply(401, null);
			},
		});

		expect(url()).toBe('/login');
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});
});
