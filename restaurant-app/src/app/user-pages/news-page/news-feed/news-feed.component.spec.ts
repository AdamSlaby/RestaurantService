import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aNewsInfo } from '../../../../testing/builders/news-info';
import { FakeBackend } from '../../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';

const FIRST_PAGE = '/news/list/info?pageNr=0';
const SECOND_PAGE = '/news/list/info?pageNr=1';
const THIRD_PAGE = '/news/list/info?pageNr=2';

async function openNewsList(...news: ReturnType<typeof aNewsInfo>[]): Promise<FakeBackend> {
	const { backend } = await renderApp('/news', {
		replies: (replies) => replies.on('GET', FIRST_PAGE).reply(200, { news, last: news.length < 5 }),
	});

	return backend;
}

/** Five news items, the size of a page the backend sends; titles "Aktualność {firstId}" and on. */
function aFullPage(firstId: number): ReturnType<typeof aNewsInfo>[] {
	return [0, 1, 2, 3, 4].map((i) => aNewsInfo({ newsId: firstId + i, title: `Aktualność ${firstId + i}` }));
}

describe('News list', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("shows each news item's date as the day the backend sends", async () => {
		await renderApp('/news', {
			replies: (backend) =>
				backend
					.on('GET', '/news/list/info?pageNr=0')
					.reply(200, { news: [aNewsInfo({ date: '2026-12-10' })], last: true }),
		});

		expect(screen.queryByText('10 grudnia 2026')).toBeInTheDocument();
	});

	it('shows the page heading', async () => {
		await renderApp('/news', {
			replies: (backend) =>
				backend.on('GET', '/news/list/info?pageNr=0').reply(200, { news: [aNewsInfo()], last: true }),
		});

		expect(screen.queryByRole('heading', { name: 'Aktualności', level: 1 })).toBeInTheDocument();
	});

	it('names each read-more link after its news item', async () => {
		await renderApp('/news', {
			replies: (backend) =>
				backend
					.on('GET', '/news/list/info?pageNr=0')
					.reply(200, { news: [aNewsInfo({ title: 'Nowe menu zimowe' })], last: true }),
		});

		expect(screen.queryByRole('link', { name: 'Czytaj więcej: Nowe menu zimowe' })).toBeInTheDocument();
	});

	it('does not announce a news image by its address', async () => {
		await renderApp('/news', {
			replies: (backend) =>
				backend
					.on('GET', '/news/list/info?pageNr=0')
					.reply(200, { news: [aNewsInfo({ imageUrl: 'https://example.test/zima.jpg' })], last: true }),
		});

		expect(screen.queryByRole('link', { name: 'Nowe menu zimowe' })).toBeInTheDocument();
		expect(screen.queryByRole('img', { name: 'https://example.test/zima.jpg' })).not.toBeInTheDocument();
	});

	it('shows each news item with its title and content', async () => {
		await openNewsList(
			aNewsInfo({ newsId: 1, title: 'Nowe menu zimowe', content: 'Od poniedziałku dania zimowe.' }),
		);

		expect(screen.queryByRole('link', { name: 'Nowe menu zimowe' })).toBeInTheDocument();
		expect(screen.queryByText('Od poniedziałku dania zimowe.')).toBeInTheDocument();
	});

	it('opens a news item from its title', async () => {
		const user = userEvent.setup();
		const backend = await openNewsList(aNewsInfo({ newsId: 4, title: 'Nowe menu zimowe' }));

		backend.on('GET', '/news/info/4').reply(200, aNewsInfo({ newsId: 4, title: 'Nowe menu zimowe' }));

		await user.click(screen.getByRole('link', { name: 'Nowe menu zimowe' }));
		await backend.settled();

		expect(screen.queryByRole('heading', { name: 'Nowe menu zimowe', level: 2 })).toBeInTheDocument();
	});

	it('opens a news item from its read-more link', async () => {
		const user = userEvent.setup();
		const backend = await openNewsList(aNewsInfo({ newsId: 4, title: 'Nowe menu zimowe' }));

		backend.on('GET', '/news/info/4').reply(200, aNewsInfo({ newsId: 4, title: 'Nowe menu zimowe' }));

		await user.click(screen.getByRole('link', { name: 'Czytaj więcej: Nowe menu zimowe' }));
		await backend.settled();

		expect(screen.queryByRole('heading', { name: 'Nowe menu zimowe', level: 2 })).toBeInTheDocument();
	});

	it('adds the next page of news below a full first page when more are asked for', async () => {
		const user = userEvent.setup();
		const backend = await openNewsList(...aFullPage(1));

		backend
			.on('GET', SECOND_PAGE)
			.reply(200, { news: [aNewsInfo({ newsId: 6, title: 'Wigilia w restauracji' })], last: true });

		await user.click(screen.getByRole('button', { name: 'Wczytaj więcej' }));
		await backend.settled();

		const titles = ['Aktualność 1', 'Wigilia w restauracji'].filter(
			(name) => screen.queryByRole('link', { name }) !== null,
		);

		expect(titles).toEqual(['Aktualność 1', 'Wigilia w restauracji']);
	});

	it('adds pages asked for one after another in page order, also when an earlier one answers later', async () => {
		const user = userEvent.setup();
		const backend = await openNewsList(...aFullPage(1));
		const second = backend.on('GET', SECOND_PAGE).replyLater(200, { news: aFullPage(6), last: false });

		backend
			.on('GET', THIRD_PAGE)
			.reply(200, { news: [aNewsInfo({ newsId: 11, title: 'Wigilia w restauracji' })], last: true });

		await user.click(screen.getByRole('button', { name: 'Wczytaj więcej' }));
		await user.click(screen.getByRole('button', { name: 'Wczytaj więcej' }));
		await backend.settled();
		second.release();
		await backend.settled();

		const titles = screen
			.queryAllByRole('link')
			.map((link) => link.textContent?.trim())
			.filter((name) => name === 'Aktualność 5' || name === 'Aktualność 6' || name === 'Wigilia w restauracji');

		expect(titles).toEqual(['Aktualność 5', 'Aktualność 6', 'Wigilia w restauracji']);
	});

	it('offers no more news after a page with fewer than five items', async () => {
		await openNewsList(aNewsInfo({ title: 'Nowe menu zimowe' }));

		expect(screen.queryByRole('link', { name: 'Nowe menu zimowe' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Wczytaj więcej' })).not.toBeInTheDocument();
	});

	it('offers no more news after a full page that is the last one', async () => {
		await renderApp('/news', {
			replies: (backend) => backend.on('GET', FIRST_PAGE).reply(200, { news: aFullPage(1), last: true }),
		});

		expect(screen.queryByRole('link', { name: 'Aktualność 5' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Wczytaj więcej' })).not.toBeInTheDocument();
	});

	it('stops offering more news when the page after a full one comes back empty', async () => {
		const user = userEvent.setup();
		const backend = await openNewsList(...aFullPage(1));

		backend.on('GET', SECOND_PAGE).reply(200, { news: [], last: true });

		await user.click(screen.getByRole('button', { name: 'Wczytaj więcej' }));
		await backend.settled();

		expect(screen.queryByRole('link', { name: 'Aktualność 1' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Wczytaj więcej' })).not.toBeInTheDocument();
	});
});
