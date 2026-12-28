import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aNews, aNewsShortInfo } from '../../../testing/builders/news-info';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { currentPage, pageEntry } from '../../../testing/pagination';
import { Queries } from '../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { asInstance, fieldOf } from '../../../testing/typed';

type User = ReturnType<typeof userEvent.setup>;

const NEWS_LIST = '/news/list';
const ADD_NEWS = '/news/';
const UPDATE_NEWS = '/news/1';
const PICTURE = new File(['jpg'], 'zima.jpg', { type: 'image/jpeg' });

async function openNewsPage(
	news = [aNewsShortInfo({ id: 1, title: 'Nowe menu zimowe' })],
	totalElements = news.length,
): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/news', {
		session: aSession({ role: 'admin', restaurantId: 'null', employeeId: '4' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('POST', NEWS_LIST).reply(200, { totalElements, news });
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

async function openNewNewsForm(user: User, totalElements?: number): Promise<FakeBackend> {
	const backend = await openNewsPage(undefined, totalElements);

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

/** The field with this label, with its messages. */
function fieldGroup(label: string): Queries {
	return within(asInstance(screen.getByLabelText(label).parentElement, HTMLElement));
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

interface LengthRule {
	field: string;
	label: string;
	max: number;
	message: string;
}

const LENGTH_RULES: LengthRule[] = [
	{
		field: 'title',
		label: 'Tytuł',
		max: 200,
		message: 'Wpisany tytuł jest za długi. Może mieć maksymalnie 200 znaków.',
	},
	{
		field: 'content',
		label: 'Treść wiadomości',
		max: 2500,
		message: 'Wpisana treść wiadomości jest za długa. Może mieć maksymalnie 2500 znaków.',
	},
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

		expect(screen.queryByText('Wiadomość została dodana', { selector: '[role=status]' })).toBeInTheDocument();
	});

	it('confirms that a news item was changed', async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(200, null);

		await retype(user, 'Tytuł', 'Nowe menu na zimę');
		await save(user, backend);

		expect(screen.queryByText('Dane zostały zaktualizowane', { selector: '[role=status]' })).toBeInTheDocument();
	});

	it('drops the confirmation of a new news item when another one is opened', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		backend.on('POST', ADD_NEWS).reply(200, null);
		backend.on('GET', '/news/details/1').reply(200, aNews());

		await choosePicture(user, [PICTURE]);
		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });
		await save(user, backend);
		await user.click(screen.getByRole('button', { name: 'Edytuj: Nowe menu zimowe' }));
		await backend.settled();

		expect(screen.queryByText(/dodana|zaktualizowane/, { selector: '[role=status]' })).not.toBeInTheDocument();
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

		backend.on('POST', ADD_NEWS).reply(400, { image: 'errors.image.required' });

		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });
		await save(user, backend);

		expect(screen.queryByText('Obraz dla wiadomości jest wymagany')).toBeInTheDocument();
	});

	it('shows the form error and no confirmation when the backend rejects the news item', async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(404, { newsId: 'errors.news.notFound' });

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

	it('goes back to the first page, where the newest news are, after a news item is created', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user, 25);

		backend.on('POST', ADD_NEWS).reply(200, null);
		await user.click(pageEntry('2'));
		await backend.settled();

		await choosePicture(user, [PICTURE]);
		await fillNewNews(user, { title: 'Koncert w sobotę', content: 'Zapraszamy o 20:00.' });
		await save(user, backend);

		expect(backend.requests('POST', NEWS_LIST).map(({ body }) => fieldOf(body, 'pageNr'))).toEqual([0, 1, 0]);
		expect(currentPage()).toBe('1');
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
		expect(screen.queryByText('Wiadomość została dodana')).toBeInTheDocument();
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

	LENGTH_RULES.forEach((rule) => {
		it(`shows a message and sends nothing when the ${rule.field} is longer than ${rule.max} characters`, async () => {
			const user = userEvent.setup();
			const backend = await openNewNewsForm(user);

			await fillNewNews(user, { title: 'Nowe menu zimowe', content: 'Od poniedziałku nowe dania.' });
			await user.clear(screen.getByLabelText(rule.label));
			await user.click(screen.getByLabelText(rule.label));
			await user.paste('x'.repeat(rule.max + 1));
			await save(user, backend);

			expect(screen.queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', ADD_NEWS)).toEqual([]);
		});
	});

	it('keeps a title longer than allowed whole instead of cutting it', async () => {
		const user = userEvent.setup();

		await openNewNewsForm(user);

		await user.click(screen.getByLabelText('Tytuł'));
		await user.paste('x'.repeat(201));

		expect(screen.getByLabelText('Tytuł')).toHaveValue('x'.repeat(201));
	});

	it('marks the title and the content as required', async () => {
		const user = userEvent.setup();

		await openNewNewsForm(user);

		const required = ['Tytuł', 'Treść wiadomości'].map((label) =>
			screen.getByLabelText(label).hasAttribute('required'),
		);

		expect(required).toEqual([true, true]);
	});

	it('shows the required-title message once an emptied title is left', async () => {
		const user = userEvent.setup();

		await openNewNewsForm(user);

		await user.type(screen.getByLabelText('Tytuł'), 'N');
		await user.clear(screen.getByLabelText('Tytuł'));
		await user.tab();

		expect(fieldGroup('Tytuł').queryByText('Tytuł jest wymagany')).toBeInTheDocument();
	});

	it('shows no message while the emptied title still has the focus', async () => {
		const user = userEvent.setup();

		await openNewNewsForm(user);

		await user.type(screen.getByLabelText('Tytuł'), 'N');
		await user.clear(screen.getByLabelText('Tytuł'));

		expect(screen.queryByText('Tytuł jest wymagany')).not.toBeInTheDocument();
	});

	it("shows the form's error summary once an emptied field is left", async () => {
		const user = userEvent.setup();

		await openNewNewsForm(user);

		await user.type(screen.getByLabelText('Tytuł'), 'N');
		await user.clear(screen.getByLabelText('Tytuł'));
		await user.tab();

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the title when an empty news item is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		await save(user, backend);

		expect(screen.getByLabelText('Tytuł')).toHaveFocus();
	});

	it('puts the focus on the content when it is the only field with an error', async () => {
		const user = userEvent.setup();
		const backend = await openNewNewsForm(user);

		await fillNewNews(user, { title: 'Nowe menu zimowe', content: '' });
		await save(user, backend);

		expect(screen.getByLabelText('Treść wiadomości')).toHaveFocus();
	});

	it('keeps the fields locked until the news item to edit has arrived', async () => {
		const user = userEvent.setup();
		const backend = await openNewsPage();
		const details = backend.on('GET', '/news/details/1').replyLater(200, aNews());

		await user.click(screen.getByRole('button', { name: 'Edytuj: Nowe menu zimowe' }));
		await backend.settled();

		const whileLoading = [screen.getByLabelText('Tytuł'), screen.getByLabelText('Treść wiadomości')].map((field) =>
			field.hasAttribute('disabled'),
		);

		details.release();
		await backend.settled();

		expect(whileLoading).toEqual([true, true]);
		expect(screen.getByLabelText('Tytuł')).toBeEnabled();
	});

	const BACKEND_FIELDS: [string, string][] = [
		['title', 'Tytuł'],
		['content', 'Treść wiadomości'],
	];

	BACKEND_FIELDS.forEach(([backendField, label]) => {
		it(`shows the backend's message about the ${backendField} under its field`, async () => {
			const user = userEvent.setup();
			const backend = await openNewsDetails(user);

			backend.on('PATCH', UPDATE_NEWS).reply(400, { [backendField]: 'test.fieldRejected' });

			await save(user, backend);

			expect(fieldGroup(label).queryByText('Pole odrzucone przez serwer')).toBeInTheDocument();
		});
	});

	it("shows the backend's message about a field the form does not have under Zapisz", async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(404, { newsId: 'errors.news.notFound' });

		await save(user, backend);

		expect(screen.queryByText('Wiadomość o podanym identyfikatorze nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the error summary once the rejected field is changed", async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(400, { title: 'test.titleTaken' });
		await save(user, backend);

		await user.type(screen.getByLabelText('Tytuł'), '!');

		expect(screen.queryByText('Tytuł jest już zajęty')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('saves again only once the rejected field is changed, putting the focus there until then', async () => {
		const user = userEvent.setup();
		const backend = await openNewsDetails(user);

		backend.on('PATCH', UPDATE_NEWS).reply(400, { title: 'test.titleTaken' });
		await save(user, backend);

		await save(user, backend);

		expect(backend.requests('PATCH', UPDATE_NEWS)).toHaveLength(1);
		expect(screen.getByLabelText('Tytuł')).toHaveFocus();
	});
});
