import { expectNoUnansweredRequests, renderApp } from '../../testing/render-app';

describe('Accept-Language', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("sends the visitor's language with a backend request", async () => {
		const { backend } = await renderApp('/main-site', {
			replies: (replies) => replies.on('GET', '/menu/meal/best').reply(200, []),
		});

		expect(backend.requests('GET', '/menu/meal/best').map((request) => request.headers['Accept-Language'])).toEqual(
			['pl'],
		);
	});
});
