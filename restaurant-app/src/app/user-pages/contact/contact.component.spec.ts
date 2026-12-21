import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { anOpeningHour } from '../../../testing/builders/opening-hour';
import { aRestaurantInfo, RestaurantInfoReply } from '../../../testing/builders/restaurant-info';
import { aServerError } from '../../../testing/builders/server-error';
import { FakeBackend } from '../../../testing/fake-backend';
import { Queries } from '../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { asInstance, fieldOf, keysOf, shownValue } from '../../../testing/typed';

type User = ReturnType<typeof userEvent.setup>;

const SEND_MAIL = '/mail/';

interface MessageValues {
	name: string;
	email: string;
	phone: string;
	subject: string;
	content: string;
}

const VALID: MessageValues = {
	name: 'Anna',
	email: 'anna.nowak@example.pl',
	phone: '123456789',
	subject: 'Rezerwacja sali',
	content: 'Czy można zarezerwować salę na 30 osób?',
};

const LABELS: Record<keyof MessageValues, string> = {
	name: 'Imię',
	email: 'E-mail',
	phone: 'Numer telefonu',
	subject: 'Temat',
	content: 'Treść',
};

const FIELD_NAMES: Record<keyof MessageValues, string> = {
	name: 'first name',
	email: 'email',
	phone: 'phone number',
	subject: 'subject',
	content: 'message',
};

/** Finds the element whose whole text, with spaces collapsed, is `text`. */
function byWholeText(text: string): (content: string, element: Element | null) => boolean {
	return (_, element) =>
		element?.textContent?.replace(/\s+/g, ' ').trim() === text &&
		Array.from(element.children).every((child) => child.textContent?.replace(/\s+/g, ' ').trim() !== text);
}

async function openContactPage(info: RestaurantInfoReply = aRestaurantInfo()): Promise<FakeBackend> {
	const { backend } = await renderApp('/contact', {
		replies: (replies) => replies.on('GET', '/restaurant/info/1').reply(200, info),
	});

	return backend;
}

/** The restaurant's details next to the form (the footer repeats some of them). */
function restaurantDetails(): Queries {
	return within(asInstance(screen.getByRole('heading', { name: 'Restaurant' }).parentElement, HTMLElement));
}

/** Fills every field with `values` (an empty value leaves the field empty) and sends. */
async function sendMessage(user: User, backend: FakeBackend, values: MessageValues): Promise<void> {
	const fields = keysOf(values);

	for (const field of fields.filter((name) => values[name] !== '')) {
		await user.type(screen.getByLabelText(LABELS[field]), values[field]);
	}

	await user.click(screen.getByRole('button', { name: 'Wyślij' }));
	await backend.settled();
}

interface Rule {
	field: keyof MessageValues;
	problem: string;
	value: string;
	message: string;
}

const RULES: Rule[] = [
	{ field: 'name', problem: 'missing', value: '', message: 'Imię jest wymagane' },
	{ field: 'name', problem: 'too short', value: 'An', message: 'Imię jest nieprawidłowe' },
	{ field: 'email', problem: 'missing', value: '', message: 'Email jest wymagany' },
	{ field: 'email', problem: 'without a domain', value: 'anna@', message: 'Email jest nieprawidłowy' },
	{ field: 'phone', problem: 'missing', value: '', message: 'Numer telefonu jest wymagany' },
	{ field: 'phone', problem: 'too short', value: '12345', message: 'Numer telefonu jest nieprawidłowy' },
	{ field: 'subject', problem: 'missing', value: '', message: 'Temat maila jest wymagany' },
	{ field: 'content', problem: 'missing', value: '', message: 'Treść maila jest wymagana' },
];

describe('Contact page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("shows the restaurant's address, phone number and email", async () => {
		await openContactPage(
			aRestaurantInfo({
				email: 'krakow@restauracja.example',
				phoneNr: '123456789',
				address: { city: 'Kraków', street: 'Floriańska', houseNr: '12', flatNr: '', postcode: '31-019' },
			}),
		);

		const details = restaurantDetails();

		expect(details.queryByText(byWholeText('ul. Floriańska 12'))).toBeInTheDocument();
		expect(details.queryByText(byWholeText('31-019 Kraków'))).toBeInTheDocument();
		expect(details.queryByText(byWholeText('12 345 67 89'))).toBeInTheDocument();
		expect(details.queryByText(byWholeText('krakow@restauracja.example'))).toBeInTheDocument();
	});

	it('adds the flat number to the address when the restaurant has one', async () => {
		await openContactPage(
			aRestaurantInfo({
				address: { city: 'Kraków', street: 'Floriańska', houseNr: '12', flatNr: '3', postcode: '31-019' },
			}),
		);

		expect(restaurantDetails().queryByText(byWholeText('ul. Floriańska 12 / 3'))).toBeInTheDocument();
	});

	it("shows the opening hours as the restaurant's times the backend sends", async () => {
		await openContactPage(aRestaurantInfo({ openingHours: [anOpeningHour()] }));

		expect(screen.queryByText(byWholeText('Poniedziałek: 10:00 - 22:00'))).toBeInTheDocument();
	});

	RULES.forEach((rule) => {
		it(`shows a message and sends nothing when the ${FIELD_NAMES[rule.field]} is ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const backend = await openContactPage();

			await sendMessage(user, backend, { ...VALID, [rule.field]: rule.value });

			expect(screen.queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', SEND_MAIL)).toEqual([]);
		});
	});

	it('cuts the subject at 100 characters', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(200, null);

		await sendMessage(user, backend, { ...VALID, subject: 'x'.repeat(101) });

		const subjects = backend.requests('POST', SEND_MAIL).map((request) => fieldOf(request.body, 'subject'));

		expect(subjects).toEqual(['x'.repeat(100)]);
	});

	it("sends the visitor's name, email, phone number, subject and message to the backend", async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(200, null);

		await sendMessage(user, backend, VALID);

		expect(backend.requests('POST', SEND_MAIL).map((request) => request.body)).toEqual([
			{
				name: 'Anna',
				email: 'anna.nowak@example.pl',
				phoneNumber: '123456789',
				subject: 'Rezerwacja sali',
				content: 'Czy można zarezerwować salę na 30 osób?',
			},
		]);
	});

	it('confirms that the message was sent', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(200, null);

		await sendMessage(user, backend, VALID);

		expect(screen.queryByText('Wiadomość została wysłana')).toBeInTheDocument();
	});

	it('shows that the message is being sent until the backend answers', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();
		const answer = backend.on('POST', SEND_MAIL).replyLater(200, null);

		await sendMessage(user, backend, VALID);

		const whileSending = screen.queryByText('Wysyłanie...') !== null;

		answer.release();
		await backend.settled();

		expect([whileSending, screen.queryByText('Wysyłanie...') !== null]).toEqual([true, false]);
	});

	it('clears the form without error messages once the message is sent', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(200, null);

		await sendMessage(user, backend, VALID);

		const values = Object.values(LABELS).map((label) => shownValue(screen.getByLabelText(label)));

		expect(values).toEqual(['', '', '', '', '']);
		expect(screen.queryByText('Imię jest wymagane')).not.toBeInTheDocument();
	});

	it("shows the backend's message next to the field it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(400, { email: 'Podany email jest za długi' });

		await sendMessage(user, backend, VALID);

		expect(screen.queryByText('Podany email jest za długi')).toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('tells the visitor when the message cannot be sent because of the server', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(500, aServerError());

		await sendMessage(user, backend, VALID);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
	});

	it("shows only the general message, not the form's error summary, when the server fails", async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(500, aServerError());

		await sendMessage(user, backend, VALID);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('stops showing that the message is being sent when the server fails without an error body', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(502, null);

		await sendMessage(user, backend, VALID);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Wysyłanie...')).not.toBeInTheDocument();
	});

	it('shows no general message when the backend rejects a field, which the form shows itself', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(400, { email: 'Podany email jest za długi' });

		await sendMessage(user, backend, VALID);

		expect(screen.queryByText('Podany email jest za długi')).toBeInTheDocument();
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});
});
