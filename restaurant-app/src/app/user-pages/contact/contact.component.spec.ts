import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { anOpeningHour } from '../../../testing/builders/opening-hour';
import { aRestaurantInfo, RestaurantInfoReply } from '../../../testing/builders/restaurant-info';
import { aServerError } from '../../../testing/builders/server-error';
import { FakeBackend } from '../../../testing/fake-backend';
import { Queries } from '../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { asInstance, keysOf, shownValue } from '../../../testing/typed';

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

/** The field with this label, with its messages. */
function fieldGroup(label: string): Queries {
	return within(asInstance(screen.getByLabelText(label).parentElement, HTMLElement));
}

interface Rule {
	field: keyof MessageValues;
	problem: string;
	value: string;
	message: string;
}

const RULES: Rule[] = [
	{ field: 'name', problem: 'missing', value: '', message: 'Imię jest wymagane' },
	{ field: 'name', problem: 'too short', value: 'A', message: 'Imię jest nieprawidłowe' },
	{
		field: 'name',
		problem: 'longer than 32 characters',
		value: 'a'.repeat(33),
		message: 'Imię jest za długie. Może mieć maksymalnie 32 znaki',
	},
	{ field: 'email', problem: 'missing', value: '', message: 'Email jest wymagany' },
	{ field: 'email', problem: 'without a domain', value: 'anna@', message: 'Email jest nieprawidłowy' },
	{ field: 'phone', problem: 'missing', value: '', message: 'Numer telefonu jest wymagany' },
	{ field: 'phone', problem: 'too short', value: '12345', message: 'Numer telefonu jest nieprawidłowy' },
	{ field: 'subject', problem: 'missing', value: '', message: 'Temat maila jest wymagany' },
	{
		field: 'subject',
		problem: 'longer than 100 characters',
		value: 'x'.repeat(101),
		message: 'Temat maila jest za długi. Może mieć maksymalnie 100 znaków',
	},
	{ field: 'content', problem: 'missing', value: '', message: 'Treść maila jest wymagana' },
	{
		field: 'content',
		problem: 'longer than 1000 characters',
		value: 'x'.repeat(1001),
		message: 'Treść maila jest za długa. Może mieć maksymalnie 1000 znaków',
	},
];

const BACKEND_FIELDS: [string, keyof MessageValues][] = [
	['name', 'name'],
	['email', 'email'],
	['phoneNumber', 'phone'],
	['subject', 'subject'],
	['content', 'content'],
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

		expect(screen.queryByText('Wiadomość została wysłana', { selector: '[role=status]' })).toBeInTheDocument();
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

		backend.on('POST', SEND_MAIL).reply(400, { email: 'errors.email.tooLong' });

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

		backend.on('POST', SEND_MAIL).reply(400, { email: 'errors.email.tooLong' });

		await sendMessage(user, backend, VALID);

		expect(screen.queryByText('Podany email jest za długi')).toBeInTheDocument();
		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	it('keeps a subject longer than allowed whole instead of cutting it', async () => {
		const user = userEvent.setup();

		await openContactPage();

		await user.type(screen.getByLabelText('Temat'), 'x'.repeat(101));

		expect(screen.getByLabelText('Temat')).toHaveValue('x'.repeat(101));
	});

	it('marks every field as required', async () => {
		await openContactPage();

		const required = Object.values(LABELS).map((label) => screen.getByLabelText(label).hasAttribute('required'));

		expect(required).toEqual([true, true, true, true, true]);
	});

	it('shows the required-name message once an emptied first name is left', async () => {
		const user = userEvent.setup();

		await openContactPage();

		await user.type(screen.getByLabelText('Imię'), 'A');
		await user.clear(screen.getByLabelText('Imię'));
		await user.tab();

		expect(fieldGroup('Imię').queryByText('Imię jest wymagane')).toBeInTheDocument();
	});

	it('shows no message while the emptied first name still has the focus', async () => {
		const user = userEvent.setup();

		await openContactPage();

		await user.type(screen.getByLabelText('Imię'), 'A');
		await user.clear(screen.getByLabelText('Imię'));

		expect(screen.queryByText('Imię jest wymagane')).not.toBeInTheDocument();
	});

	it('shows no error summary while only a correctly filled field has been left', async () => {
		const user = userEvent.setup();

		await openContactPage();

		await user.type(screen.getByLabelText('Imię'), 'Anna');
		await user.tab();

		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it("shows the form's error summary once an emptied field is left", async () => {
		const user = userEvent.setup();

		await openContactPage();

		await user.type(screen.getByLabelText('Imię'), 'A');
		await user.clear(screen.getByLabelText('Imię'));
		await user.tab();

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the first field with an error when the form is sent empty', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		await sendMessage(user, backend, { name: '', email: '', phone: '', subject: '', content: '' });

		expect(screen.getByLabelText('Imię')).toHaveFocus();
	});

	it('puts the focus on the email when it is the first field with an error', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		await sendMessage(user, backend, { ...VALID, email: 'anna@', content: '' });

		expect(screen.getByLabelText('E-mail')).toHaveFocus();
	});

	it('disables the send button while the message is being sent', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();
		const answer = backend.on('POST', SEND_MAIL).replyLater(200, null);

		await sendMessage(user, backend, VALID);

		expect(screen.getByRole('button', { name: 'Wyślij' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	BACKEND_FIELDS.forEach(([backendField, field]) => {
		it(`shows the backend's message about the ${FIELD_NAMES[field]} under that field`, async () => {
			const user = userEvent.setup();
			const backend = await openContactPage();

			backend.on('POST', SEND_MAIL).reply(400, { [backendField]: 'test.fieldRejected' });

			await sendMessage(user, backend, VALID);

			expect(fieldGroup(LABELS[field]).queryByText('Pole odrzucone przez serwer')).toBeInTheDocument();
		});
	});

	it("shows the backend's message about a field the form does not have under the send button", async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(400, { restaurantId: 'test.noRestaurant' });

		await sendMessage(user, backend, VALID);

		expect(screen.queryByText('Restauracja nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the error summary once the rejected field is changed", async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(400, { email: 'errors.email.tooLong' });
		await sendMessage(user, backend, VALID);

		await user.type(screen.getByLabelText('E-mail'), 'x');

		expect(screen.queryByText('Podany email jest za długi')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('sends nothing again and puts the focus on the rejected field until it is changed', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(400, { email: 'errors.email.tooLong' });
		await sendMessage(user, backend, VALID);

		await user.click(screen.getByRole('button', { name: 'Wyślij' }));
		await backend.settled();

		expect(backend.requests('POST', SEND_MAIL)).toHaveLength(1);
		expect(screen.getByLabelText('E-mail')).toHaveFocus();
	});

	it('leaves no earlier backend message or error summary once a corrected message is sent', async () => {
		const user = userEvent.setup();
		const backend = await openContactPage();

		backend.on('POST', SEND_MAIL).reply(400, { email: 'errors.email.tooLong' });
		await sendMessage(user, backend, VALID);
		backend.on('POST', SEND_MAIL).reply(200, null);

		await user.clear(screen.getByLabelText('E-mail'));
		await user.type(screen.getByLabelText('E-mail'), 'anna@example.pl');
		await user.click(screen.getByRole('button', { name: 'Wyślij' }));
		await backend.settled();

		expect(screen.queryByText('Wiadomość została wysłana')).toBeInTheDocument();
		expect(screen.queryByText('Podany email jest za długi')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});
});
