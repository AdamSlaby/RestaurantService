import { screen, within } from '@testing-library/angular';

import { aSession } from '../../../testing/builders/session';
import { answerDashboard } from '../../../testing/dashboard';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';

describe('Dashboard', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('asks for the figures of all restaurants when an admin sees all restaurants', async () => {
		const { backend } = await renderApp('/admin/dashboard', {
			session: aSession({ role: 'admin', restaurantId: 'null' }),
			replies: (replies) => answerDashboard(replies, 'null'),
		});

		expect(
			['/order/active', '/order/statistic/income', '/order/statistic/hours'].map(
				(path) => backend.requests('GET', path).length,
			),
		).toEqual([1, 1, 1]);
	});

	it("shows an active order's time in Warsaw time, read from the backend's UTC time", async () => {
		await renderApp('/admin/dashboard', {
			session: aSession({ role: 'manager', restaurantId: '1' }),
			replies: (replies) => {
				answerDashboard(replies, '1');
				replies.on('GET', '/order/active?rId=1').reply(200, [
					{
						id: 12,
						orderType: 'Online',
						orderDate: '2026-07-14T17:30:00',
						dishesInfo: [{ name: 'Żurek', amount: 2 }],
					},
				]);
			},
		});

		const row = within(screen.getByRole('row', { name: /Żurek/ }));

		expect(row.getAllByRole('cell').map((cell) => cell.textContent?.trim())).toContain('19:30');
	});
});
