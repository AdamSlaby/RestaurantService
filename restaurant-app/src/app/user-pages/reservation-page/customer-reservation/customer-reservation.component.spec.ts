import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aServerError } from '../../../../testing/builders/server-error';
import { FakeBackend } from '../../../../testing/fake-backend';
import { Queries } from '../../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';
import { chooseTwoPeopleOn15DecemberAt17, TODAY } from '../../../../testing/reservation-steps';
import { asInstance, fieldOf, keysOf } from '../../../../testing/typed';

type User = ReturnType<typeof userEvent.setup>;

const RESERVE = '/restaurant/reservation/';

interface CustomerValues {
	firstName: string;
	surname: string;
	email: string;
	phone: string;
}

const VALID: CustomerValues = {
	firstName: 'Anna',
	surname: 'Nowak',
	email: 'anna.nowak@example.pl',
	phone: '123456789',
};

const LABELS: Record<keyof CustomerValues, string> = {
	firstName: 'Imię',
	surname: 'Nazwisko',
	email: 'E-mail',
	phone: 'Numer telefonu',
};

const FIELD_NAMES: Record<keyof CustomerValues, string> = {
	firstName: 'first name',
	surname: 'surname',
	email: 'email',
	phone: 'phone number',
};

async function openCustomerStep(user: User): Promise<FakeBackend> {
	const { backend } = await renderApp('/reservation', { today: TODAY });

	await chooseTwoPeopleOn15DecemberAt17(user, backend);

	return backend;
}

/** Fills every field with `values` (an empty value leaves the field empty) and submits. */
async function reserve(user: User, backend: FakeBackend, values: CustomerValues): Promise<void> {
	const fields = keysOf(values);

	for (const field of fields.filter((name) => values[name] !== '')) {
		await user.type(screen.getByLabelText(LABELS[field]), values[field]);
	}

	await user.click(screen.getByRole('button', { name: 'Zarezerwuj' }));
	await backend.settled();
}

/** The field with this label, with its messages. */
function fieldGroup(label: string): Queries {
	return within(asInstance(screen.getByLabelText(label).parentElement, HTMLElement));
}

interface Rule {
	field: keyof CustomerValues;
	problem: string;
	value: string;
	message: string;
}

const RULES: Rule[] = [
	{ field: 'firstName', problem: 'missing', value: '', message: 'Imię jest wymagane' },
	{ field: 'firstName', problem: 'too short', value: 'An', message: 'Imię jest nieprawidłowe' },
	{
		field: 'firstName',
		problem: 'longer than 32 characters',
		value: 'a'.repeat(33),
		message: 'Imię jest za długie. Może mieć maksymalnie 32 znaki',
	},
	{ field: 'surname', problem: 'missing', value: '', message: 'Nazwisko jest wymagane' },
	{ field: 'surname', problem: 'too short', value: 'No', message: 'Nazwisko jest nieprawidłowe' },
	{
		field: 'surname',
		problem: 'longer than 32 characters',
		value: 'b'.repeat(33),
		message: 'Nazwisko jest za długie. Może mieć maksymalnie 32 znaki',
	},
	{ field: 'email', problem: 'missing', value: '', message: 'Email jest wymagany' },
	{ field: 'email', problem: 'without a domain', value: 'anna@', message: 'Email jest nieprawidłowy' },
	{ field: 'phone', problem: 'missing', value: '', message: 'Numer telefonu jest wymagany' },
	{ field: 'phone', problem: 'too short', value: '12345', message: 'Numer telefonu jest nieprawidłowy' },
];

const BACKEND_FIELDS: [string, keyof CustomerValues][] = [
	['name', 'firstName'],
	['surname', 'surname'],
	['email', 'email'],
	['phoneNr', 'phone'],
];

describe('Reservation customer step', () => {
	afterEach(() => expectNoUnansweredRequests());

	RULES.forEach((rule) => {
		it(`shows a message and sends nothing when the ${FIELD_NAMES[rule.field]} is ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const backend = await openCustomerStep(user);

			await reserve(user, backend, { ...VALID, [rule.field]: rule.value });

			expect(screen.queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', RESERVE)).toEqual([]);
		});
	});

	it('sends the customer, the chosen time, the number of people and the table to the backend', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(200, null);

		await reserve(user, backend, VALID);

		expect(backend.requests('POST', RESERVE).map((request) => request.body)).toEqual([
			{
				restaurantId: '1',
				name: 'Anna',
				surname: 'Nowak',
				email: 'anna.nowak@example.pl',
				phoneNr: '123456789',
				fromHour: '2026-12-15T17:00:00.000Z',
				peopleNr: 2,
				tableIds: [3],
			},
		]);
	});

	it('sends the phone number without spaces', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(200, null);

		await reserve(user, backend, { ...VALID, phone: '123 456 789' });

		const phones = backend.requests('POST', RESERVE).map((request) => fieldOf(request.body, 'phoneNr'));

		expect(phones).toEqual(['123456789']);
	});

	it('confirms the reservation once the backend accepts it', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(200, null);

		await reserve(user, backend, VALID);

		expect(
			screen.queryByText(
				'Termin został zarezerwowany. Potwierdzenie znajduje się na podanej skrzynce pocztowej.',
			),
		).toBeInTheDocument();
	});

	it('starts the next reservation on an empty date step once one is confirmed', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(200, null);
		await reserve(user, backend, VALID);

		await user.click(screen.getByRole('button', { name: 'Nawigacja' }));
		await user.click(screen.getByRole('link', { name: 'rezerwacja' }));
		await backend.settled();

		expect(screen.queryByRole('heading', { name: 'Zarezerwuj stolik już dzisiaj' })).toBeInTheDocument();
		expect(screen.queryAllByRole('button', { pressed: true })).toEqual([]);
	});

	it('starts an empty reservation after the visitor leaves the reservation pages and comes back', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		await user.click(screen.getByRole('button', { name: 'Nawigacja' }));
		await user.click(screen.getByRole('link', { name: 'kontakt' }));
		await backend.settled();
		await user.click(screen.getByRole('button', { name: 'Nawigacja' }));
		await user.click(screen.getByRole('link', { name: 'rezerwacja' }));
		await backend.settled();

		expect(screen.queryAllByRole('button', { pressed: true })).toEqual([]);
	});

	it('clears the form without error messages once the reservation is confirmed', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(200, null);

		await reserve(user, backend, VALID);

		const values = Object.values(LABELS).map(
			(label) => asInstance(screen.getByLabelText(label), HTMLInputElement).value,
		);

		expect(values).toEqual(['', '', '', '']);
		expect(screen.queryByText('Imię jest wymagane')).not.toBeInTheDocument();
	});

	it("shows the backend's message when the term is already reserved", async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(400, { email: 'W podanym terminie rezerwacja już istnieje' });

		await reserve(user, backend, VALID);

		expect(screen.queryByText('W podanym terminie rezerwacja już istnieje')).toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it("shows the backend's message next to the phone number", async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(400, { phoneNr: 'Podany numer telefonu jest nieprawidłowy' });

		await reserve(user, backend, VALID);

		expect(screen.queryByText('Podany numer telefonu jest nieprawidłowy')).toBeInTheDocument();
	});

	it("shows the backend's messages about the time and the table", async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(400, {
			fromHour: 'Data i godzina rezerwacji muszą być z przyszłości',
			tableId: 'Stolik o podanym identyfikatorze nie istnieje',
		});

		await reserve(user, backend, VALID);

		expect(screen.queryByText('Data i godzina rezerwacji muszą być z przyszłości')).toBeInTheDocument();
		expect(screen.queryByText('Stolik o podanym identyfikatorze nie istnieje')).toBeInTheDocument();
	});

	it("shows only the general message, not the form's error summary, when the server fails", async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(500, aServerError());

		await reserve(user, backend, VALID);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('shows the general message when the server fails without an error body', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(502, null);

		await reserve(user, backend, VALID);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('sends the customer back to the date step when nothing was chosen yet', async () => {
		await renderApp('/reservation/customer', { today: TODAY });

		expect(screen.queryByRole('heading', { name: 'Zarezerwuj stolik już dzisiaj' })).toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: 'Podaj swoje dane' })).not.toBeInTheDocument();
	});

	it('keeps a surname longer than allowed whole instead of cutting it', async () => {
		const user = userEvent.setup();

		await openCustomerStep(user);

		await user.type(screen.getByLabelText('Nazwisko'), 'b'.repeat(33));

		expect(screen.getByLabelText('Nazwisko')).toHaveValue('b'.repeat(33));
	});

	it('marks every field as required', async () => {
		const user = userEvent.setup();

		await openCustomerStep(user);

		const required = Object.values(LABELS).map((label) => screen.getByLabelText(label).hasAttribute('required'));

		expect(required).toEqual([true, true, true, true]);
	});

	it('shows the required-surname message once an emptied surname is left', async () => {
		const user = userEvent.setup();

		await openCustomerStep(user);

		await user.type(screen.getByLabelText('Nazwisko'), 'N');
		await user.clear(screen.getByLabelText('Nazwisko'));
		await user.tab();

		expect(fieldGroup('Nazwisko').queryByText('Nazwisko jest wymagane')).toBeInTheDocument();
	});

	it('shows no message while the emptied surname still has the focus', async () => {
		const user = userEvent.setup();

		await openCustomerStep(user);

		await user.type(screen.getByLabelText('Nazwisko'), 'N');
		await user.clear(screen.getByLabelText('Nazwisko'));

		expect(screen.queryByText('Nazwisko jest wymagane')).not.toBeInTheDocument();
	});

	it("shows the form's error summary once an emptied field is left", async () => {
		const user = userEvent.setup();

		await openCustomerStep(user);

		await user.type(screen.getByLabelText('Nazwisko'), 'N');
		await user.clear(screen.getByLabelText('Nazwisko'));
		await user.tab();

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the first field with an error when the form is sent empty', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		await reserve(user, backend, { firstName: '', surname: '', email: '', phone: '' });

		expect(screen.getByLabelText('Imię')).toHaveFocus();
	});

	it('puts the focus on the phone number when it is the first field with an error', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		await reserve(user, backend, { ...VALID, phone: '12345' });

		expect(screen.getByLabelText('Numer telefonu')).toHaveFocus();
	});

	it('disables the reserve button while the reservation is being sent', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);
		const answer = backend.on('POST', RESERVE).replyLater(200, null);

		await reserve(user, backend, VALID);

		expect(screen.getByRole('button', { name: 'Zarezerwuj' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	BACKEND_FIELDS.forEach(([backendField, field]) => {
		it(`shows the backend's message about the ${FIELD_NAMES[field]} under that field`, async () => {
			const user = userEvent.setup();
			const backend = await openCustomerStep(user);

			backend.on('POST', RESERVE).reply(400, { [backendField]: 'Pole odrzucone przez serwer' });

			await reserve(user, backend, VALID);

			expect(fieldGroup(LABELS[field]).queryByText('Pole odrzucone przez serwer')).toBeInTheDocument();
		});
	});

	it("shows the backend's message about a field the form does not have under the reserve button", async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(400, { restaurantId: 'Restauracja nie istnieje' });

		await reserve(user, backend, VALID);

		expect(screen.queryByText('Restauracja nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the error summary once the rejected field is changed", async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(400, { phoneNr: 'Podany numer telefonu jest nieprawidłowy' });
		await reserve(user, backend, VALID);

		await user.clear(screen.getByLabelText('Numer telefonu'));
		await user.type(screen.getByLabelText('Numer telefonu'), '987654321');

		expect(screen.queryByText('Podany numer telefonu jest nieprawidłowy')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('sends nothing again and puts the focus on the rejected field until it is changed', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(400, { phoneNr: 'Podany numer telefonu jest nieprawidłowy' });
		await reserve(user, backend, VALID);

		await user.click(screen.getByRole('button', { name: 'Zarezerwuj' }));
		await backend.settled();

		expect(backend.requests('POST', RESERVE)).toHaveLength(1);
		expect(screen.getByLabelText('Numer telefonu')).toHaveFocus();
	});

	it('leaves no earlier backend message or error summary once a corrected reservation is confirmed', async () => {
		const user = userEvent.setup();
		const backend = await openCustomerStep(user);

		backend.on('POST', RESERVE).reply(400, { phoneNr: 'Podany numer telefonu jest nieprawidłowy' });
		await reserve(user, backend, VALID);
		backend.on('POST', RESERVE).reply(200, null);

		await user.clear(screen.getByLabelText('Numer telefonu'));
		await user.type(screen.getByLabelText('Numer telefonu'), '987654321');
		await user.click(screen.getByRole('button', { name: 'Zarezerwuj' }));
		await backend.settled();

		expect(
			screen.queryByText(
				'Termin został zarezerwowany. Potwierdzenie znajduje się na podanej skrzynce pocztowej.',
			),
		).toBeInTheDocument();
		expect(screen.queryByText('Podany numer telefonu jest nieprawidłowy')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});
});
