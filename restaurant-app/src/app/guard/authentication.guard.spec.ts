import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aRestaurantDetails } from '../../testing/builders/restaurant-details';
import { aRestaurantShortInfo } from '../../testing/builders/restaurant-short-info';
import { aSession } from '../../testing/builders/session';
import { answerDashboard } from '../../testing/dashboard';
import { FakeBackend } from '../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../testing/render-app';
import { contentsOf } from '../../testing/storage';

const STATISTICS = '/order/statistic/';
const CHART = {
	Xlabel: 'statistics.chart.axis.orderType',
	Ylabel: 'statistics.chart.axis.orders',
	name: 'statistics.chart.title.compareOrdersAmount',
	series: [],
};

function restaurantList(backend: FakeBackend): void {
	backend.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
}

function statisticsPage(backend: FakeBackend): void {
	restaurantList(backend);
	backend.on('POST', STATISTICS).reply(200, CHART);
}

describe('Worker page access', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('shows the login page instead of a worker page for someone not logged in', async () => {
		const { backend, url } = await renderApp('/admin/orders');

		expect(url()).toBe('/login');
		expect(backend.requests('POST', '/order/list')).toEqual([]);
	});

	it("does not load the worker area's code for someone not logged in", async () => {
		const { lazyRoutesLoaded } = await renderApp('/admin/orders');

		expect(lazyRoutesLoaded).toEqual([]);
	});

	it('opens an admin-only page for an admin', async () => {
		const { backend, url } = await renderApp('/admin/restaurant', {
			session: aSession({ role: 'admin' }),
			replies: (replies) => {
				restaurantList(replies);
				replies.on('GET', '/restaurant/details/1').reply(200, aRestaurantDetails());
			},
		});

		expect(url()).toBe('/admin/restaurant');
		expect(backend.requests('GET', '/restaurant/details/1').length).toBe(1);
	});

	it("opens a manager's page for a manager", async () => {
		const { backend, url } = await renderApp('/admin/statistics', {
			session: aSession({ role: 'manager' }),
			replies: statisticsPage,
		});

		expect(url()).toBe('/admin/statistics');
		expect(backend.requests('POST', STATISTICS).length).toBe(1);
	});

	it('opens the dashboard instead of an admin-only page for a manager', async () => {
		const { url } = await renderApp('/admin/news', {
			session: aSession({ role: 'manager' }),
			replies: (replies) => answerDashboard(replies, '1'),
		});

		expect(url()).toBe('/admin');
	});

	it('opens the orders for a waiter', async () => {
		const { backend, url } = await renderApp('/admin/orders', {
			session: aSession({ role: 'waiter' }),
			replies: (replies) => {
				restaurantList(replies);
				replies.on('POST', '/order/list').reply(200, { totalElements: 0, orders: [] });
			},
		});

		expect(url()).toBe('/admin/orders');
		expect(backend.requests('POST', '/order/list').length).toBe(1);
	});

	it("opens the dashboard instead of a manager's page for a waiter", async () => {
		const { url } = await renderApp('/admin/employees', {
			session: aSession({ role: 'waiter' }),
			replies: (replies) => answerDashboard(replies, '1'),
		});

		expect(url()).toBe('/admin');
	});

	it('asks the backend once who is logged in, not on every page', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/statistics', {
			session: aSession({ role: 'manager' }),
			replies: (replies) => {
				statisticsPage(replies);
				answerDashboard(replies, '1');
			},
		});

		await user.click(screen.getAllByRole('link', { name: 'Panel główny' })[0]);
		await backend.settled();

		expect(backend.requests('GET', '/employee/own/profile').length).toBe(1);
	});

	it('opens the login page when the stored session is no longer known to the backend', async () => {
		const { url } = await renderApp('/admin/orders', {
			session: aSession({ role: 'waiter' }),
			replies: (replies) => replies.on('GET', '/employee/own/profile').reply(401, null),
		});

		expect(url()).toBe('/login');
		expect(contentsOf(localStorage)).toEqual({});
	});

	it("sends the CSRF cookie's value with a write, and no token of its own", async () => {
		document.cookie = 'XSRF-TOKEN=csrf-1; path=/';

		const { backend } = await renderApp('/admin/statistics', {
			session: aSession({ role: 'manager' }),
			replies: statisticsPage,
		});

		document.cookie = 'XSRF-TOKEN=; path=/; max-age=0';

		expect(
			backend
				.requests('POST', STATISTICS)
				.map(({ headers }) => [headers['X-Xsrf-Token'] ?? headers['X-XSRF-TOKEN'], headers['Authorization']]),
		).toEqual([['csrf-1', undefined]]);
	});
});

describe('Login page access', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('opens the dashboard instead of the login page for someone already logged in', async () => {
		const { url } = await renderApp('/login', {
			session: aSession(),
			replies: (replies) => answerDashboard(replies, '1'),
		});

		expect(url()).toBe('/admin');
	});

	it('shows the login page even when no restaurant was chosen on the public site', async () => {
		await renderApp('/login', { restaurantId: null });

		expect(screen.queryByRole('button', { name: 'Zaloguj się' })).toBeInTheDocument();
	});
});
