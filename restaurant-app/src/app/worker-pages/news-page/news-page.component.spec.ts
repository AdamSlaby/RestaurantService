import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aNews, aNewsShortInfo } from '../../../testing/builders/news-info';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { currentPage, pageEntry } from '../../../testing/pagination';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { fieldOf } from '../../../testing/typed';

type User = ReturnType<typeof userEvent.setup>;

const NEWS_LIST = '/news/list';

const WINTER_MENU = aNewsShortInfo({ id: 1, employeeId: 1, title: 'Nowe menu zimowe', date: '2026-12-10' });
const CONCERT = aNewsShortInfo({ id: 3, employeeId: 2, title: 'Koncert w sobotę', date: '2026-11-28' });

const FIRST_REQUEST = { sortEvent: null, pageNr: 0 };
const DATE_SORT = { column: 'date', direction: 0 };

async function openNewsPage(totalElements = 2): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/news', {
		session: aSession({ role: 'admin', restaurantId: 'null' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('POST', NEWS_LIST).reply(200, { totalElements, news: [WINTER_MENU, CONCERT] });
		},
	});

	return backend;
}

function bodies(backend: FakeBackend): unknown[] {
	return backend.requests('POST', NEWS_LIST).map((request) => request.body);
}

function lastBody(backend: FakeBackend): unknown {
	const all = bodies(backend);

	return all[all.length - 1];
}

async function goToPage(user: User, backend: FakeBackend, page: string): Promise<void> {
	await user.click(pageEntry(page));
	await backend.settled();
}

async function sortByDate(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('columnheader', { name: 'Data publikacji' }));
	await backend.settled();
}

async function confirmRemoval(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Usuń: Nowe menu zimowe' }));
	await user.click(screen.getByRole('button', { name: 'Tak' }));
	await backend.settled();
}

async function openNewsDetails(user: User): Promise<FakeBackend> {
	const backend = await openNewsPage();

	backend.on('GET', '/news/details/1').reply(200, aNews({ info: { newsId: 1, title: 'Nowe menu zimowe' } }));
	await user.click(screen.getByRole('button', { name: 'Edytuj: Nowe menu zimowe' }));
	await backend.settled();

	return backend;
}

describe('Worker news page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("names each row's actions after the news title", async () => {
		await openNewsPage();

		expect(screen.queryByRole('button', { name: 'Zobacz pełne informacje: Nowe menu zimowe' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Edytuj: Nowe menu zimowe' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Usuń: Nowe menu zimowe' })).toBeInTheDocument();
	});

	it("names the publication-date filter's calendar button", async () => {
		await openNewsPage();

		expect(screen.queryByRole('button', { name: 'Wybierz datę publikacji' })).toBeInTheDocument();
	});

	it('names the button that closes the news details', async () => {
		const user = userEvent.setup();

		await openNewsDetails(user);

		expect(screen.queryByRole('button', { name: 'Zamknij detale wiadomości' })).toBeInTheDocument();
	});

	it('describes the news picture in Polish', async () => {
		const user = userEvent.setup();

		await openNewsDetails(user);

		expect(screen.queryByRole('img', { name: 'Aktualne zdjęcie wiadomości' })).toBeInTheDocument();
	});

	it('describes the preview of a chosen picture', async () => {
		const user = userEvent.setup();

		await openNewsDetails(user);

		await user.upload(
			screen.getByLabelText('Zdjęcie wiadomości'),
			new File(['jpg'], 'zima.jpg', { type: 'image/jpeg' }),
		);

		expect(await screen.findByRole('img', { name: 'Podgląd wybranego zdjęcia' })).toBeInTheDocument();
	});

	it('names the content field by its label', async () => {
		const user = userEvent.setup();

		await openNewsDetails(user);

		expect(screen.queryByRole('textbox', { name: 'Treść wiadomości' })).toBeInTheDocument();
	});

	it('empties the form at once when a new news item is started after editing one', async () => {
		const user = userEvent.setup();

		await openNewsDetails(user);

		await user.click(screen.getByRole('button', { name: 'Stwórz nową wiadomość' }));

		expect(screen.getByLabelText('Tytuł')).toHaveValue('');
	});

	it('lists the news the backend sends with their authors and publication days', async () => {
		await openNewsPage();

		const rows = ['Nowe menu zimowe', 'Koncert w sobotę'].map((title) => {
			const row = within(screen.getByRole('row', { name: new RegExp(title) }));

			return [row.getByRole('rowheader'), ...row.getAllByRole('cell').slice(0, 3)].map((cell) =>
				cell.textContent?.trim(),
			);
		});

		expect(rows).toEqual([
			['1', '1', 'Nowe menu zimowe', '10 gru 2026'],
			['3', '2', 'Koncert w sobotę', '28 lis 2026'],
		]);
	});

	it('asks for the first page, unfiltered and unsorted, when it opens', async () => {
		const backend = await openNewsPage();

		expect(bodies(backend)).toEqual([FIRST_REQUEST]);
	});

	it('searches by news identifier, employee identifier and title', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		await user.type(screen.getByPlaceholderText('Identyfikator wiadomości'), '3');
		await user.type(screen.getByPlaceholderText('Identyfikator pracownika'), '2');
		await user.type(screen.getByPlaceholderText('Tytuł wiadomości'), 'Koncert');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({
			newsId: '3',
			employeeId: '2',
			title: 'Koncert',
			sortEvent: null,
			pageNr: 0,
		});
	});

	it('searches by publication day', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		await user.type(screen.getByPlaceholderText('Data publikacji wiadomości'), '2026-12-10');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({ date: '2026-12-10', sortEvent: null, pageNr: 0 });
	});

	it('loads the page chosen in the pagination', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage(25);

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({ sortEvent: null, pageNr: 1 });
		expect(currentPage()).toBe('2');
	});

	it('sorts by publication day ascending, then descending, then not at all', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		await sortByDate(user, backend);
		await sortByDate(user, backend);
		await sortByDate(user, backend);

		expect(bodies(backend).map((body) => fieldOf(body, 'sortEvent'))).toEqual([
			null,
			DATE_SORT,
			{ column: 'date', direction: 1 },
			{ column: 'date', direction: 2 },
		]);
	});

	it('keeps the sort when another page is loaded', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage(25);

		await sortByDate(user, backend);

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({ sortEvent: DATE_SORT, pageNr: 1 });
	});

	it('keeps the sort when searching', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		await sortByDate(user, backend);

		await user.type(screen.getByPlaceholderText('Tytuł wiadomości'), 'Koncert');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({ title: 'Koncert', sortEvent: DATE_SORT, pageNr: 0 });
	});

	it('goes back to the first page of the pagination after a search', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage(25);

		await goToPage(user, backend, '2');

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({ sortEvent: null, pageNr: 0 });
		expect(currentPage()).toBe('1');
	});

	it("stays on the search's first page when the answer for an earlier page arrives after it", async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage(25);

		const pageTwo = backend.on('POST', NEWS_LIST).replyLater(200, { totalElements: 25, news: [] });

		await goToPage(user, backend, '2');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();
		pageTwo.release();
		await backend.settled();

		expect(currentPage()).toBe('1');
	});

	it("shows the search's results, not an earlier page's answer that arrives after them", async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage(25);

		const pageTwo = backend.on('POST', NEWS_LIST).replyLater(200, {
			totalElements: 25,
			news: [aNewsShortInfo({ id: 9, title: 'Stara wiadomość' })],
		});

		await goToPage(user, backend, '2');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();
		pageTwo.release();
		await backend.settled();

		expect(screen.queryByRole('cell', { name: 'Nowe menu zimowe' })).toBeInTheDocument();
		expect(screen.queryByRole('cell', { name: 'Stara wiadomość' })).not.toBeInTheDocument();
	});

	it('goes back to the first page on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage(25);

		await user.type(screen.getByPlaceholderText('Tytuł wiadomości'), 'Koncert');
		await goToPage(user, backend, '2');

		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({
			newsId: null,
			employeeId: null,
			title: null,
			date: null,
			sortEvent: null,
			pageNr: 0,
		});
		expect(currentPage()).toBe('1');
	});

	it('stops sorting and clears the sort arrow on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		await sortByDate(user, backend);

		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(fieldOf(lastBody(backend), 'sortEvent')).toBeNull();
		expect(screen.getByRole('columnheader', { name: 'Data publikacji' }).getAttribute('aria-sort')).toBe('none');
	});

	it('opens the news details from a row', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		backend.on('GET', '/news/details/1').reply(200, aNews({ info: { newsId: 1, title: 'Nowe menu zimowe' } }));

		await user.click(screen.getByRole('button', { name: 'Zobacz pełne informacje: Nowe menu zimowe' }));
		await backend.settled();

		expect(screen.queryByRole('heading', { name: 'Detale wiadomości' })).toBeInTheDocument();
	});

	it('asks for confirmation before removing a news item', async () => {
		const user = userEvent.setup();

		await openNewsPage();

		await user.click(screen.getByRole('button', { name: 'Usuń: Nowe menu zimowe' }));

		expect(
			within(screen.getByRole('dialog')).queryByRole('heading', {
				name: 'Czy usunąć wiadomość o identyfikatorze 1?',
			}),
		).toBeInTheDocument();
	});

	it('removes the news item after confirmation and loads the list again', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		backend.on('DELETE', '/news/1').reply(200, null);

		await confirmRemoval(user, backend);

		expect(backend.requests('DELETE', '/news/1').length).toBe(1);
		expect(bodies(backend).length).toBe(2);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('goes to the page before when the only news item on the last page is removed', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage(11);

		await goToPage(user, backend, '2');
		backend.on('DELETE', '/news/1').reply(200, null);
		backend.on('POST', NEWS_LIST).reply(200, { totalElements: 10, news: [] });

		await confirmRemoval(user, backend);

		expect(bodies(backend).map((body) => fieldOf(body, 'pageNr'))).toEqual([0, 1, 1, 0]);
		expect(currentPage()).toBe('1');
	});

	it('keeps the news item when the removal is cancelled', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		await user.click(screen.getByRole('button', { name: 'Usuń: Nowe menu zimowe' }));
		await user.click(screen.getByRole('button', { name: 'Anuluj' }));
		await backend.settled();

		expect(backend.requests('DELETE', '/news/1')).toEqual([]);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('shows why the backend refused the removal', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		backend.on('DELETE', '/news/1').reply(404, { newsId: 'errors.news.notFound' });

		await confirmRemoval(user, backend);

		expect(
			within(screen.getByRole('dialog')).queryByText('Wiadomość o podanym identyfikatorze nie istnieje'),
		).toBeInTheDocument();
	});

	it('shows a general message when the removal fails without a reason', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		backend.on('DELETE', '/news/1').reply(500, null);

		await confirmRemoval(user, backend);

		expect(within(screen.getByRole('dialog')).queryByText('Nie udało się usunąć wiadomości.')).toBeInTheDocument();
	});

	it('disables Tak while a news item is being removed', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();
		const answer = backend.on('DELETE', '/news/1').replyLater(200, null);

		await user.click(screen.getByRole('button', { name: 'Usuń: Nowe menu zimowe' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it('enables Tak again after a failed removal', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		backend.on('DELETE', '/news/1').reply(500, null);

		await user.click(screen.getByRole('button', { name: 'Usuń: Nowe menu zimowe' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeEnabled();
	});

	it("shows its own message in the dialog, not the server's or the general one, when the server fails the removal", async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		backend.on('DELETE', '/news/1').reply(500, aServerError());

		await confirmRemoval(user, backend);

		expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
			'Nie udało się usunąć wiadomości.',
		);
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it('opens the removal dialog without the message of an earlier refusal', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		backend.on('DELETE', '/news/1').reply(500, null);
		await confirmRemoval(user, backend);
		await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Anuluj' }));

		await user.click(screen.getByRole('button', { name: 'Usuń: Nowe menu zimowe' }));

		expect(
			within(screen.getByRole('dialog')).queryByText('Nie udało się usunąć wiadomości.'),
		).not.toBeInTheDocument();
	});

	it('says there are no news and how to add one when the list is empty', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		backend.on('POST', NEWS_LIST).reply(200, { totalElements: 0, news: [] });
		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(screen.queryByText('Brak wiadomości')).toBeInTheDocument();
		expect(screen.queryByText('Nową pozycję dodasz przyciskiem „Stwórz nową wiadomość”.')).toBeInTheDocument();
		expect(screen.queryByLabelText('Previous')).not.toBeInTheDocument();
	});

	it('says when no news match the filters, and clears the filters', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();

		backend.on('POST', NEWS_LIST).reply(200, { totalElements: 0, news: [] });
		await user.type(screen.getByPlaceholderText('Tytuł wiadomości'), 'Bal');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		const message = screen.queryByText('Żadna wiadomość nie pasuje do filtrów');

		backend.on('POST', NEWS_LIST).reply(200, { totalElements: 1, news: [WINTER_MENU] });
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
		await backend.settled();

		expect(message).not.toBeNull();
		expect(message).not.toBeInTheDocument();
		expect(screen.getByPlaceholderText('Tytuł wiadomości')).toHaveDisplayValue('');
		expect(screen.queryByRole('row', { name: /Nowe menu zimowe/ })).toBeInTheDocument();
	});
});
