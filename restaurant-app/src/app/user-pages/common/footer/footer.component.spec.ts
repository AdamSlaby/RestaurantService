import { screen } from '@testing-library/angular';

import { anOpeningHour } from '../../../../testing/builders/opening-hour';
import { aRestaurantInfo } from '../../../../testing/builders/restaurant-info';
import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';

describe('Public page footer', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("shows the opening hours as the restaurant's times the backend sends", async () => {
		await renderApp('/menu', {
			replies: (backend) => {
				backend.on('GET', '/menu/dishes').reply(200, []);
				backend.on('GET', '/menu/type/').reply(200, []);
				backend
					.on('GET', '/restaurant/info/1')
					.reply(200, aRestaurantInfo({ openingHours: [anOpeningHour()] }));
			},
		});

		expect(screen.queryByText('10:00 - 22:00')).toBeInTheDocument();
	});

	it('asks for no details and shows no failure while no restaurant is chosen, as on the login page', async () => {
		const { backend } = await renderApp('/login', { restaurantId: null });

		expect(backend.requests('GET', '/restaurant/info/null')).toEqual([]);
	});
});
