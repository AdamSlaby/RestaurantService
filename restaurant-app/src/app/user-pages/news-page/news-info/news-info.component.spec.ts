import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aNewsInfo, NewsInfoReply } from '../../../../testing/builders/news-info';
import { FakeBackend } from '../../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';

async function openNews(news: NewsInfoReply): Promise<FakeBackend> {
	const { backend } = await renderApp(`/news/${news.newsId}`, {
		replies: (replies) => replies.on('GET', `/news/info/${news.newsId}`).reply(200, news),
	});

	return backend;
}

describe('News detail', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('keeps the line breaks the author typed', async () => {
		await openNews(aNewsInfo({ newsId: 7, content: 'Pierwszy akapit.\nDrugi akapit.' }));

		expect(screen.getByText(/Pierwszy akapit\./).innerText).toBe('Pierwszy akapit.\nDrugi akapit.');
	});

	it('shows text that looks like markup as it was typed, without turning it into HTML', async () => {
		await openNews(
			aNewsInfo({ newsId: 7, content: 'Promocja <b>-20%</b> <a href="https://example.test">tutaj</a>' }),
		);

		expect(screen.queryByText('Promocja <b>-20%</b> <a href="https://example.test">tutaj</a>')).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: 'tutaj' })).not.toBeInTheDocument();
	});

	it("shows the news item's title and date", async () => {
		await openNews(aNewsInfo({ newsId: 7, title: 'Wigilia w restauracji', date: '2026-12-10' }));

		expect(screen.queryByRole('heading', { name: 'Wigilia w restauracji', level: 2 })).toBeInTheDocument();
		expect(screen.queryByText('10 grudnia 2026')).toBeInTheDocument();
	});

	it('takes the visitor back to the news list', async () => {
		const user = userEvent.setup();
		const backend = await openNews(aNewsInfo({ newsId: 7, title: 'Wigilia w restauracji' }));

		backend
			.on('GET', '/news/list/info?pageNr=0')
			.reply(200, { news: [aNewsInfo({ newsId: 1, title: 'Nowe menu zimowe' })], last: true });

		await user.click(screen.getByRole('link', { name: 'Powrót do aktualności >' }));
		await backend.settled();

		expect(screen.queryByRole('link', { name: 'Czytaj więcej: Nowe menu zimowe' })).toBeInTheDocument();
	});
});
