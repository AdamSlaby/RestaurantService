import { aSession } from '../../testing/builders/session';
import { answerDashboard } from '../../testing/dashboard';
import { expectNoUnansweredRequests, renderApp } from '../../testing/render-app';

describe('Bearer token', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("sends the worker navigation's restaurant list without a token", async () => {
		const { backend } = await renderApp('/admin/dashboard', {
			session: aSession({ role: 'admin', restaurantId: '1' }),
			replies: (replies) => answerDashboard(replies, '1'),
		});

		expect(backend.requests('GET', '/restaurant/').map((request) => request.headers['Authorization'])).toEqual([
			undefined,
		]);
	});

	it("sends a public page's requests without a token while an employee is logged in", async () => {
		const { backend } = await renderApp('/main-site', {
			session: aSession(),
			replies: (replies) => replies.on('GET', '/menu/meal/best').reply(200, []),
		});

		expect(backend.requests('GET', '/menu/meal/best').map((request) => request.headers['Authorization'])).toEqual([
			undefined,
		]);
	});
});
