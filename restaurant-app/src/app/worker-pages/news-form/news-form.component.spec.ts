import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aNews, aNewsShortInfo } from '../../../testing/builders/news-info';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { asInstance } from '../../../testing/typed';

type User = ReturnType<typeof userEvent.setup>;

const NEWS_LIST = '/news/list';
const ADD_NEWS = '/news/';
const UPDATE_NEWS = '/news/1';
const PICTURE = new File(['jpg'], 'zima.jpg', { type: 'image/jpeg' });

async function openNewsPage(news = [aNewsShortInfo({ id: 1, title: 'Nowe menu zimowe' })]): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/news', {
		session: aSession({ role: 'admin', restaurantId: 'null', employeeId: '4' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('POST', NEWS_LIST).reply(200, { totalElements: news.length, news });
		},
	});

	return backend;
}

async function openNewsDetails(user: User): Promise<FakeBackend> {
	const backend = await openNewsPage();

	backend.on('GET', '/news/details/1').reply(
		200,
		aNews({
			info: { newsId: 1, title: 'Nowe menu zimowe', content: 'Od poniedziałku nowe dania.' },
			employeeName: 'Anna Nowak',
		}),
	);
	await user.click(screen.getByRole('button', { name: 'Edytuj: Nowe menu zimowe' }));
	await backend.settled();

	return backend;
}

async function openNewNewsForm(user: User): Promise<FakeBackend> {
	const backend = await openNewsPage();

	await user.click(screen.getByRole('button', { name: 'Stwórz nową wiadomość' }));

	return backend;
}

async function fillNewNews(user: User, values: { title: string; content: string }): Promise<void> {
	if (values.title !== '') {
		await user.type(screen.getByLabelText('Tytuł'), values.title);
	}

	if (values.content !== '') {
		await user.type(screen.getByLabelText('Treść wiadomości'), values.content);
	}
}

async function choosePicture(user: User, files: File[]): Promise<void> {
	await user.upload(screen.getByLabelText('Zdjęcie wiadomości'), files);
}

async function retype(user: User, label: string, value: string): Promise<void> {
	await user.clear(screen.getByLabelText(label));
	await user.type(screen.getByLabelText(label), value);
}

async function save(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Zapisz' }));
	await backend.settled();
}

/** The multipart fields a request carried; a file shows as `file <name>`. */
function fieldsOf(body: unknown): Record<string, string> {
	const fields: Record<string, string> = {};

	asInstance(body, FormData).forEach(
		(value, name) => (fields[name] = value instanceof File ? `file ${value.name}` : value),
	);

	return fields;
}

function sent(backend: FakeBackend, method: 'POST' | 'PATCH', path: string): Record<string, string>[] {
	return backend.requests(method, path).map((request) => fieldsOf(request.body));
}

interface Rule {
	field: string;
	values: { title: string; content: string };
	message: string;
}

const RULES: Rule[] = [
	{ field: 'title', values: { title: '', content: 'Od poniedziałku nowe dania.' }, message: 'Tytuł jest wymagany' },
	{ field: 'content', values: { title: 'Nowe menu zimowe', content: '' }, message: 'Treść wiadomości jest wymagana' },
];

describe('News form', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('fills the form with the news item and names its author', async () => {
		const user = userEvent.setup();

		await openNewsDetails(user);

		expect([
			asInstance(screen.getByLabelText('Tytuł'), HTMLInputElement).value,
			asInstance(screen.getByLabelText('Treść wiadomości'), HTMLTextAreaElement).value,
		]).toEqual(['Nowe menu zimowe', 'Od poniedziałku nowe dania.']);
		expect(screen.queryByText('Twórca: Anna Nowak')).toBeInTheDocument();
	});

	it("shows the chosen news item, not an earlier one's answer that arrives after it", async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage([
			aNewsShortInfo({ id: 1, title: 'Nowe menu zimowe' }),
			aNewsShortInfo({ id: 2, title: 'Koncert w sobotę' }),
		]);

		const first = backend
			.on('GET', '/news/details/1')
			.replyLater(200, aNews({ info: { newsId: 1, title: 'Nowe menu zimowe', content: 'Od poniedziałku.' } }));

		backend
			.on('GET', '/news/details/2')
			.reply(200, aNews({ info: { newsId: 2, title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' } }));
		await user.click(screen.getByRole('button', { name: 'Edytuj: Nowe menu zimowe' }));
		await user.click(screen.getByRole('button', { name: 'Edytuj: Koncert w sobotę' }));
		await backend.settled();
		first.release();
		await backend.settled();

		expect(asInstance(screen.getByLabelText('Tytuł'), HTMLInputElement).value).toBe('Koncert w sobotę');
	});

	RULES.forEach((rule) => {
		it(`shows a message and sends nothing when the ${rule.field} is missing`, async () => {
			const user = userEvent.setup();
			const backend = await openNewNewsForm(user);

			await fillNewNews(user, rule.values);
			await save(user, backend);

			expect(screen.queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', ADD_NEWS)).toEqual([]);
		});
	});

	it('cuts the title at 200 characters', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(200, null);

		await user.click(screen.getByLabelText('Tytuł'));
		await user.paste('x'.repeat(201));
		await fillNewNews(user, { title: '', content: 'Od poniedziałku nowe dania.' });
		await save(user, backend);

		expect(sent(backend, 'POST', ADD_NEWS).map((fields) => fields['title'])).toEqual(['x'.repeat(200)]);
	});

	it('cuts the content at 2500 characters', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(200, null);

		await fillNewNews(user, { title: 'Nowe menu zimowe', content: '' });
		await user.click(screen.getByLabelText('Treść wiadomości'));
		await user.paste('x'.repeat(2501));
		await save(user, backend);

		expect(sent(backend, 'POST', ADD_NEWS).map((fields) => fields['content'])).toEqual(['x'.repeat(2500)]);
	});

	it('sends a new news item with its picture and the logged-in employee as author', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(200, null);

		await choosePicture(user, [PICTURE]);
		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });
		await save(user, backend);

		expect(sent(backend, 'POST', ADD_NEWS)).toEqual([
			{ employeeId: '4', image: 'file zima.jpg', title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' },
		]);
	});

	it('confirms that a new news item was saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(200, null);

		await choosePicture(user, [PICTURE]);
		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });
		await save(user, backend);

		expect(screen.queryByText('Dane zostały zaktualizowane')).toBeInTheDocument();
	});

	it('sends the changed news item without a picture when none was chosen', async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(200, null);

		await retype(user, 'Tytuł', 'Nowe menu na zimę');
		await save(user, backend);

		expect(sent(backend, 'PATCH', UPDATE_NEWS)).toEqual([
			{ employeeId: '4', title: 'Nowe menu na zimę', content: 'Od poniedziałku nowe dania.' },
		]);
	});

	it('sends a newly chosen picture with the changed news item', async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(200, null);

		await choosePicture(user, [PICTURE]);
		await save(user, backend);

		expect(sent(backend, 'PATCH', UPDATE_NEWS)).toEqual([
			{
				employeeId: '4',
				image: 'file zima.jpg',
				title: 'Nowe menu zimowe',
				content: 'Od poniedziałku nowe dania.',
			},
		]);
	});

	it("shows the backend's message under the picture when the backend rejects it", async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(400, { image: 'Obraz dla wiadomości jest wymagany' });

		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });
		await save(user, backend);

		expect(screen.queryByText('Obraz dla wiadomości jest wymagany')).toBeInTheDocument();
	});

	it('shows the form error and no confirmation when the backend rejects the news item', async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(404, { newsId: 'Wiadomość o podanym iddentyfikatorze nie istnieje' });

		await save(user, backend);

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
		expect(screen.queryByText('Dane zostały zaktualizowane')).not.toBeInTheDocument();
	});

	it("shows only the general message, not the form's error summary, when the server fails", async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(500, aServerError());

		await save(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('closes the details and keeps the news list', async () => {
		const user = userEvent.setup();

		await openNewsDetails(user);

		await user.click(screen.getByRole('button', { name: 'Zamknij detale wiadomości' }));

		expect(screen.queryByRole('heading', { name: 'Detale wiadomości' })).not.toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: 'Lista opublikowanych wiadomości' })).toBeInTheDocument();
	});

	it('loads the list again after a news item is created', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(200, null);

		await choosePicture(user, [PICTURE]);
		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });
		await save(user, backend);

		expect(backend.requests('POST', NEWS_LIST).length).toBe(2);
	});

	it('loads the list again after a news item is changed', async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(200, null);

		await retype(user, 'Tytuł', 'Nowe menu na zimę');
		await save(user, backend);

		expect(backend.requests('POST', NEWS_LIST).length).toBe(2);
	});

	it('empties the form and keeps the confirmation after a news item is created', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(200, null);

		await choosePicture(user, [PICTURE]);
		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });
		await save(user, backend);

		expect([
			asInstance(screen.getByLabelText('Tytuł'), HTMLInputElement).value,
			asInstance(screen.getByLabelText('Treść wiadomości'), HTMLTextAreaElement).value,
			asInstance(screen.getByLabelText('Zdjęcie wiadomości'), HTMLInputElement).files?.length,
		]).toEqual(['', '', 0]);
		expect(screen.queryByText('Dane zostały zaktualizowane')).toBeInTheDocument();
	});

	it('creates nothing more when the emptied form is saved again', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(200, null);

		await choosePicture(user, [PICTURE]);
		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });
		await save(user, backend);
		await save(user, backend);

		expect(backend.requests('POST', ADD_NEWS).length).toBe(1);
	});

	it('sends a news item once when Zapisz is clicked twice in quick succession', async () => {
		const user = userEvent.setup({ delay: null });
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(200, null);
		await choosePicture(user, [PICTURE]);
		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });

		await user.dblClick(screen.getByRole('button', { name: 'Zapisz' }));
		await backend.settled();

		expect(backend.requests('POST', ADD_NEWS).length).toBe(1);
	});

	it('sends no picture after the choice was cleared', async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(200, null);
		await choosePicture(user, [PICTURE]);
		await save(user, backend);

		await choosePicture(user, []);
		await retype(user, 'Tytuł', 'Nowe menu na zimę');
		await save(user, backend);

		expect(sent(backend, 'PATCH', UPDATE_NEWS)[1]).toEqual({
			employeeId: '4',
			title: 'Nowe menu na zimę',
			content: 'Od poniedziałku nowe dania.',
		});
	});
});
