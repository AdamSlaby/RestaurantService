import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aRestaurantDetails, anOpeningHours } from '../../../testing/builders/restaurant-details';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { ADMIN_IN_KRAKOW, chooseGdansk, TWO_RESTAURANTS } from '../../../testing/worker-restaurant';

async function openRestaurantPage(details = aRestaurantDetails()): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/restaurant', {
		session: aSession({ role: 'admin', restaurantId: '1' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('GET', '/restaurant/details/1').reply(200, details);
		},
	});

	return backend;
}

const UPDATE = '/restaurant/1';

/** Hours and minutes shown by a day's opening or closing time picker. */
function timeShown(groupName: string): string {
	const picker = within(screen.getByRole('group', { name: groupName }));

	return [picker.getByRole('textbox', { name: 'Hours' }), picker.getByRole('textbox', { name: 'Minutes' })]
		.map((field) => (field as HTMLInputElement).value)
		.join(':');
}

type User = ReturnType<typeof userEvent.setup>;

const ADD = '/restaurant/new';
const ALL_RESTAURANTS = '/restaurant/';
const STORED_HOURS = [1, 2, 3, 4, 5, 6, 7].map((day) => ({
	hourId: day,
	weekDayNr: day,
	fromHour: '2026-12-15T10:00:00.000Z',
	toHour: '2026-12-15T22:00:00.000Z',
}));

interface Fields {
	phoneNr: string;
	email: string;
	deliveryFee: string;
	minimalDeliveryPrice: string;
	city: string;
	street: string;
	houseNr: string;
	flatNr: string;
	postcode: string;
}

const LABELS: Record<keyof Fields, string> = {
	phoneNr: 'Numer telefonu:',
	email: 'E-mail:',
	deliveryFee: 'Opłata za dowóz:',
	minimalDeliveryPrice: 'Minimalna kwota zakupu online:',
	city: 'Miasto:',
	street: 'Ulica:',
	houseNr: 'Numer domu:',
	flatNr: 'Numer mieszkania:',
	postcode: 'Kod pocztowy:',
};

const GDANSK: Fields = {
	phoneNr: '987654321',
	email: 'gdansk@restauracja.example',
	deliveryFee: '7.5',
	minimalDeliveryPrice: '50',
	city: 'Gdańsk',
	street: 'Długa',
	houseNr: '5',
	flatNr: '1',
	postcode: '80-827',
};

function valueOf(label: string): string {
	return (screen.getByLabelText(label) as HTMLInputElement).value;
}

/** Clears the field and types `value` into it, unless it is empty. */
async function retype(user: User, label: string, value: string): Promise<void> {
	await user.clear(screen.getByLabelText(label));

	if (value !== '') {
		await user.type(screen.getByLabelText(label), value);
	}
}

async function fill(user: User, values: Fields): Promise<void> {
	for (const field of Object.keys(values) as (keyof Fields)[]) {
		await retype(user, LABELS[field], values[field]);
	}
}

async function save(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Zapisz' }));
	await backend.settled();
}

async function startNewRestaurant(user: User): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Dodaj nową restaurację' }));
}

interface Rule {
	field: keyof Fields;
	problem: string;
	value: string;
	message: string;
}

const RULES: Rule[] = [
	{ field: 'phoneNr', problem: 'missing', value: '', message: 'Numer telefonu jest wymagany' },
	{ field: 'phoneNr', problem: 'too short', value: '12345', message: 'Numer telefonu jest nieprawidłowy' },
	{ field: 'email', problem: 'missing', value: '', message: 'Email jest wymagany' },
	{ field: 'email', problem: 'without a domain', value: 'krakow@', message: 'Email jest nieprawidłowy' },
	{ field: 'deliveryFee', problem: 'missing', value: '', message: 'Opłata za dowóz jest wymagana' },
	{ field: 'deliveryFee', problem: 'negative', value: '-1', message: 'Opłata za dowóz nie może być liczbą ujemną' },
	{
		field: 'minimalDeliveryPrice',
		problem: 'missing',
		value: '',
		message: 'Minimalna kwota zakupu online jest wymagana',
	},
	{
		field: 'minimalDeliveryPrice',
		problem: 'negative',
		value: '-1',
		message: 'Minimalna kwota zakupu online nie może być liczbą ujemną',
	},
	{ field: 'city', problem: 'missing', value: '', message: 'Miasto jest wymagane' },
	{ field: 'city', problem: 'one with a digit', value: 'Kr4ków', message: 'Miasto jest nieprawidłowe' },
	{ field: 'street', problem: 'missing', value: '', message: 'Nazwa ulicy jest wymagana' },
	{ field: 'street', problem: 'too short', value: 'Fl', message: 'Nazwa ulicy jest nieprawidłowa' },
	{ field: 'houseNr', problem: 'missing', value: '', message: 'Numer domu jest wymagany' },
	{ field: 'houseNr', problem: '0', value: '0', message: 'Numer domu jest nieprawidłowy' },
	{ field: 'flatNr', problem: 'missing', value: '', message: 'Numer mieszkania jest wymagany' },
	{ field: 'flatNr', problem: '0', value: '0', message: 'Numer mieszkania jest nieprawidłowy' },
	{ field: 'postcode', problem: 'missing', value: '', message: 'Kod pocztowy jest wymagany' },
	{ field: 'postcode', problem: 'without the hyphen', value: '31019', message: 'Kod pocztowy jest nieprawidłowy' },
];

async function openRestaurantPageForAllRestaurants(): Promise<{ backend: FakeBackend }> {
	return renderApp('/admin/restaurant', {
		session: aSession({ role: 'admin', restaurantId: 'null' }),
		replies: (replies) => replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]),
	});
}

describe('Restaurant page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("names each day's opening hours and its opening and closing time pickers", async () => {
		await openRestaurantPage();

		expect(screen.queryByRole('group', { name: 'Poniedziałek:' })).toBeInTheDocument();
		expect(screen.queryByRole('group', { name: 'Poniedziałek: otwarcie' })).toBeInTheDocument();
		expect(screen.queryByRole('group', { name: 'Niedziela: zamknięcie' })).toBeInTheDocument();
	});

	it("names each table's remove button and the add button", async () => {
		await openRestaurantPage();

		expect(screen.queryByRole('button', { name: 'Usuń stolik nr 1' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Dodaj stolik' })).toBeInTheDocument();
	});

	it("shows each day's opening hours as the wall-clock times the backend sends", async () => {
		await openRestaurantPage(
			aRestaurantDetails({
				openingHours: [
					anOpeningHours(1, { fromHour: '2026-12-15T08:30:00', toHour: '2026-12-15T23:15:00' }),
					...[2, 3, 4, 5, 6, 7].map((day) => anOpeningHours(day)),
				],
			}),
		);

		expect([timeShown('Poniedziałek: otwarcie'), timeShown('Poniedziałek: zamknięcie')]).toEqual([
			'08:30',
			'23:15',
		]);
	});

	it('sends unchanged opening hours back with the same wall-clock times', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage(
			aRestaurantDetails({
				openingHours: [
					anOpeningHours(1, { fromHour: '2026-12-15T08:30:00', toHour: '2026-12-15T23:15:00' }),
					...[2, 3, 4, 5, 6, 7].map((day) => anOpeningHours(day)),
				],
			}),
		);

		backend.on('PUT', UPDATE).reply(200, null);

		await user.click(screen.getByRole('button', { name: 'Zapisz' }));
		await backend.settled();

		const monday = backend
			.requests('PUT', UPDATE)
			.map(
				(request) => (request.body as { openingHours: { fromHour: string; toHour: string }[] }).openingHours[0],
			);

		expect(monday.map((day) => [day.fromHour, day.toHour])).toEqual([
			['2026-12-15T08:30:00.000Z', '2026-12-15T23:15:00.000Z'],
		]);
	});

	it('sends an opening time changed in its picker', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();
		const opening = within(screen.getByRole('group', { name: 'Poniedziałek: otwarcie' }));

		backend.on('PUT', UPDATE).reply(200, null);
		await user.clear(opening.getByRole('textbox', { name: 'Hours' }));
		await user.type(opening.getByRole('textbox', { name: 'Hours' }), '9');
		await user.clear(opening.getByRole('textbox', { name: 'Minutes' }));
		await user.type(opening.getByRole('textbox', { name: 'Minutes' }), '45');
		await user.tab();
		await save(user, backend);

		const monday = backend
			.requests('PUT', UPDATE)
			.map((request) => (request.body as { openingHours: { fromHour: string }[] }).openingHours[0].fromHour);

		expect(monday.map((time) => time.slice(11))).toEqual(['09:45:00.000Z']);
	});

	it("fills the form with the restaurant's contact, online sale details and address", async () => {
		await openRestaurantPage();

		expect((Object.keys(LABELS) as (keyof Fields)[]).map((field) => valueOf(LABELS[field]))).toEqual([
			'123456789',
			'krakow@restauracja.example',
			'9.99',
			'40',
			'Kraków',
			'Floriańska',
			'12',
			'3',
			'31-019',
		]);
	});

	it("lists the restaurant's tables with their seats", async () => {
		await openRestaurantPage();

		expect(screen.queryByText('Stolik nr 1, liczba miejsc: 4')).toBeInTheDocument();
		expect(screen.queryByText('Stolik nr 2, liczba miejsc: 2')).toBeInTheDocument();
	});

	RULES.forEach((rule) => {
		it(`shows a message and saves nothing when the ${rule.field} is ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const backend = await openRestaurantPage();

			await retype(user, LABELS[rule.field], rule.value);
			await save(user, backend);

			expect(screen.queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('PUT', UPDATE)).toEqual([]);
		});
	});

	it('sends the changed restaurant with its opening hours and tables', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('PUT', UPDATE).reply(200, null);

		await retype(user, 'E-mail:', 'kontakt@restauracja.example');
		await retype(user, 'Opłata za dowóz:', '12.5');
		await save(user, backend);

		expect(backend.requests('PUT', UPDATE).map((request) => request.body)).toEqual([
			{
				restaurantId: 1,
				email: 'kontakt@restauracja.example',
				phoneNr: '123456789',
				deliveryFee: 12.5,
				minimalDeliveryPrice: 40,
				address: { city: 'Kraków', street: 'Floriańska', houseNr: '12', flatNr: '3', postcode: '31-019' },
				openingHours: STORED_HOURS,
				tables: [
					{ id: 1, seatsNr: 4 },
					{ id: 2, seatsNr: 2 },
				],
			},
		]);
	});

	it('confirms that the restaurant was saved', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('PUT', UPDATE).reply(200, null);

		await save(user, backend);

		expect(screen.queryByText('Dane zostały zaktualizowane')).toBeInTheDocument();
	});

	it("shows the backend's message under the address field it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('PUT', UPDATE).reply(400, { 'address.houseNr': 'Numer domu jest zbyt długi' });

		await save(user, backend);

		expect(screen.queryByText('Numer domu jest zbyt długi')).toBeInTheDocument();
	});

	it("shows only the general message, not the form's error summary, when the server fails", async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('PUT', UPDATE).reply(500, aServerError());

		await save(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('shows the form error and no confirmation when the backend rejects the restaurant', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('PUT', UPDATE).reply(400, { email: 'Podany email jest za długi' });

		await save(user, backend);

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
		expect(screen.queryByText('Dane zostały zaktualizowane')).not.toBeInTheDocument();
	});

	it('adds a table with the seats the backend gives it', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('GET', '/restaurant/table?seats=6&restaurantId=1').reply(200, { id: 3, seatsNr: 6 });

		await user.type(screen.getByPlaceholderText('Wpisz liczbę miejsc'), '6');
		await user.click(screen.getByRole('button', { name: 'Dodaj stolik' }));
		await backend.settled();

		expect(screen.queryByText('Stolik nr 3, liczba miejsc: 6')).toBeInTheDocument();
	});

	it('removes a table at once through the backend', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('DELETE', '/restaurant/table?tableId=1&restaurantId=1').reply(200, null);

		await user.click(screen.getByRole('button', { name: 'Usuń stolik nr 1' }));
		await backend.settled();

		expect(backend.requests('DELETE', '/restaurant/table?tableId=1&restaurantId=1').length).toBe(1);
		expect(screen.queryByText('Stolik nr 1, liczba miejsc: 4')).not.toBeInTheDocument();
	});

	it('empties the form for a new restaurant', async () => {
		const user = userEvent.setup();

		await openRestaurantPage();

		await startNewRestaurant(user);

		expect([valueOf('E-mail:'), valueOf('Miasto:')]).toEqual(['', '']);
		expect(screen.queryByText('Stolik nr 1, liczba miejsc: 4')).not.toBeInTheDocument();
	});

	it('sends a new restaurant to the backend', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('POST', ADD).reply(200, null);
		await startNewRestaurant(user);

		await fill(user, GDANSK);
		await save(user, backend);

		expect(
			backend
				.requests('POST', ADD)
				.map((request) => request.body as { email: string; address: unknown })
				.map((body) => [body.email, body.address]),
		).toEqual([
			[
				'gdansk@restauracja.example',
				{ city: 'Gdańsk', street: 'Długa', houseNr: '5', flatNr: '1', postcode: '80-827' },
			],
		]);
	});

	it("goes back to the restaurant's own data from a new restaurant", async () => {
		const user = userEvent.setup();

		await openRestaurantPage();
		await startNewRestaurant(user);

		await user.click(screen.getByRole('button', { name: 'Edytuj dane restauracji' }));

		expect([valueOf('E-mail:'), valueOf('Miasto:')]).toEqual(['krakow@restauracja.example', 'Kraków']);
	});

	it("goes back to the restaurant's saved data, not the data first loaded, from a new restaurant", async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('PUT', UPDATE).reply(200, null);
		await retype(user, 'E-mail:', 'kontakt@restauracja.example');
		await save(user, backend);
		await startNewRestaurant(user);

		await user.click(screen.getByRole('button', { name: 'Edytuj dane restauracji' }));

		expect(valueOf('E-mail:')).toBe('kontakt@restauracja.example');
	});

	it("shows the backend's message under the opening hour it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('PUT', UPDATE).reply(400, { 'openingHours[0].fromHour': 'Godzina otwrcia jest wymagana' });

		await save(user, backend);

		expect(screen.queryByText('Godzina otwrcia jest wymagana')).toBeInTheDocument();
	});

	it('starts a new restaurant with its own empty opening hours', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		await startNewRestaurant(user);
		await backend.settled();

		expect([timeShown('Poniedziałek: otwarcie'), timeShown('Niedziela: zamknięcie')]).toEqual([':', ':']);
	});

	it('sends a new restaurant without an id and with its own seven days of opening hours', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('POST', ADD).reply(200, null);
		await startNewRestaurant(user);

		await fill(user, GDANSK);
		await save(user, backend);

		const sent = backend
			.requests('POST', ADD)
			.map(
				(request) =>
					request.body as { restaurantId: unknown; openingHours: { weekDayNr: number; fromHour: unknown }[] },
			);

		expect(
			sent.map((body) => [body.restaurantId, body.openingHours.map((day) => [day.weekDayNr, day.fromHour])]),
		).toEqual([[null, [1, 2, 3, 4, 5, 6, 7].map((day) => [day, null])]]);
	});

	it('empties the form and keeps the confirmation after a new restaurant is saved', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('POST', ADD).reply(200, null);
		backend.on('GET', ALL_RESTAURANTS).reply(200, [aRestaurantShortInfo()]);
		await startNewRestaurant(user);
		await fill(user, GDANSK);

		await save(user, backend);

		expect([valueOf('E-mail:'), valueOf('Miasto:')]).toEqual(['', '']);
		expect(screen.queryByText('Dane zostały zaktualizowane')).toBeInTheDocument();
	});

	it('creates nothing more when the emptied new-restaurant form is saved again', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('POST', ADD).reply(200, null);
		await startNewRestaurant(user);
		await fill(user, GDANSK);

		await save(user, backend);
		await save(user, backend);

		expect(backend.requests('POST', ADD).length).toBe(1);
	});

	it("loads the worker menu's restaurant list again after a new restaurant is saved", async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantPage();

		backend.on('POST', ADD).reply(200, null);
		await startNewRestaurant(user);
		await fill(user, GDANSK);

		await save(user, backend);

		expect(backend.requests('GET', ALL_RESTAURANTS).length).toBe(2);
	});

	it('sends the restaurant once when Zapisz is clicked twice in quick succession', async () => {
		const user = userEvent.setup({ delay: null });
		const backend = await openRestaurantPage();

		backend.on('PUT', UPDATE).reply(200, null);

		await user.dblClick(screen.getByRole('button', { name: 'Zapisz' }));
		await backend.settled();

		expect(backend.requests('PUT', UPDATE).length).toBe(1);
	});

	it('asks an admin seeing all restaurants to choose one and asks for no details', async () => {
		const { backend } = await openRestaurantPageForAllRestaurants();

		expect(
			screen.queryByText(
				'Wybierz restaurację z listy u góry, aby zobaczyć jej dane, albo dodaj nową restaurację.',
			),
		).toBeInTheDocument();
		expect(backend.requests('GET', '/restaurant/details/null')).toEqual([]);
	});

	it('lets an admin seeing all restaurants add a new one but not edit', async () => {
		const user = userEvent.setup();

		await openRestaurantPageForAllRestaurants();

		await startNewRestaurant(user);

		expect(screen.queryByLabelText('E-mail:')).toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Edytuj dane restauracji' })).toBeDisabled();
	});

	it('shows the data of the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/restaurant', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('GET', '/restaurant/details/1').reply(200, aRestaurantDetails());
			},
		});

		backend
			.on('GET', '/restaurant/details/2')
			.reply(200, aRestaurantDetails({ restaurantId: 2, email: 'gdansk@restauracja.example' }));

		await chooseGdansk(user, backend);

		expect(valueOf('E-mail:')).toBe('gdansk@restauracja.example');
	});
});
