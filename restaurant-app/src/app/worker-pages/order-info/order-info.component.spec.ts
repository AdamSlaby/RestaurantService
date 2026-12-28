import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { anOnlineOrderInfo, anOrderShortInfo, aRestaurantOrderInfo } from '../../../testing/builders/order';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { currentPage, pageEntry } from '../../../testing/pagination';
import { Queries } from '../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { asInstance, fieldOf, keysOf } from '../../../testing/typed';

type User = ReturnType<typeof userEvent.setup>;

const ORDER_LIST = '/order/list';
const VALIDATE = '/menu/meal/valid/1';
const ADD_RESTAURANT_ORDER = '/order/restaurant';
const UPDATE_RESTAURANT_ORDER = '/order/restaurant/update/2';
const RESERVE = '/order/reserve';
const ZUREK_TWICE = { dishId: 1, name: 'Żurek', amount: 2, price: 37 };
const NO_STOCK = 'Brak składników do przygotowania dania';

async function openOrdersPage(totalElements = 3): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/orders', {
		session: aSession({ role: 'manager', restaurantId: '1' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('POST', ORDER_LIST).reply(200, {
				totalElements,
				orders: [
					anOrderShortInfo({ id: 1, type: 'ONLINE' }),
					anOrderShortInfo({ id: 2, type: 'RESTAURANT' }),
					anOrderShortInfo({ id: 3, type: 'RESTAURANT', completed: true }),
				],
			});
		},
	});

	backend.on('GET', '/menu/meal/all').reply(200, [
		{ id: 1, name: 'Żurek', price: 18.5 },
		{ id: 2, name: 'Pierogi ruskie', price: 24 },
	]);
	backend.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo({ city: 'Kraków' }));
	backend.on('GET', '/restaurant/tables/1').reply(200, [1, 2, 3, 4]);

	return backend;
}

async function openOnlineOrder(user: User, info = anOnlineOrderInfo()): Promise<FakeBackend> {
	const backend = await openOrdersPage();

	backend.on('GET', '/order/info/1?type=ONLINE').reply(200, info);
	await user.click(screen.getByRole('button', { name: 'Zobacz detale zamówienia 1' }));
	await backend.settled();

	return backend;
}

async function openRestaurantOrder(user: User, info = aRestaurantOrderInfo()): Promise<FakeBackend> {
	const backend = await openOrdersPage();

	backend.on('GET', '/order/info/2?type=RESTAURANT').reply(200, info);
	await user.click(screen.getByRole('button', { name: 'Zobacz detale zamówienia 2' }));
	await backend.settled();

	return backend;
}

async function openNewOrder(user: User, type: 'online' | 'na miejscu', totalElements?: number): Promise<FakeBackend> {
	const backend = await openOrdersPage(totalElements);

	await user.click(screen.getByRole('button', { name: `Dodaj nowe zamówienie ${type}` }));
	await backend.settled();

	return backend;
}

async function addDish(user: User, backend: FakeBackend, dish: string, amount: string): Promise<void> {
	await user.type(screen.getByPlaceholderText('Wpisz nazwę posiłku'), dish);
	await user.type(screen.getByPlaceholderText('Wpisz ilość'), amount);
	await user.click(screen.getByRole('button', { name: 'Dodaj' }));
	await backend.settled();
}

async function chooseTable(user: User, table: string): Promise<void> {
	const tables = screen.getByRole('combobox', { name: 'Numer stolika:' });

	await user.selectOptions(tables, within(tables).getByRole('option', { name: table }));
}

async function save(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Zapisz' }));
	await backend.settled();
}

/** The order's dish table: the second table on the page, after the order list. */
function dishRows(): string[][] {
	const dishTable = within(screen.getAllByRole('table')[1]);

	return dishTable
		.getAllByRole('row')
		.slice(1)
		.map((row: HTMLElement) =>
			within(row)
				.queryAllByRole('cell')
				.map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim() ?? ''),
		);
}

function valueOf(label: string): string {
	return asInstance(screen.getByLabelText(label), HTMLInputElement).value;
}

/** The field with this label, with its messages. */
function fieldGroup(label: string): Queries {
	return within(asInstance(screen.getByLabelText(label).parentElement, HTMLElement));
}

/** The text shown under a read-only caption such as "Data zamówienia:". */
function shownUnder(caption: string): string | undefined {
	return screen.getByText(caption).nextElementSibling?.textContent?.replace(/\s+/g, ' ').trim();
}

interface CustomerValues {
	firstName: string;
	surname: string;
	email: string;
	phone: string;
	city: string;
	street: string;
	houseNr: string;
	flatNr: string;
	postcode: string;
}

const CUSTOMER: CustomerValues = {
	firstName: 'Anna',
	surname: 'Nowak',
	email: 'anna.nowak@example.pl',
	phone: '987654321',
	city: 'Kraków',
	street: 'Długa',
	houseNr: '5',
	flatNr: '2',
	postcode: '31-147',
};

const LABELS: Record<keyof CustomerValues, string> = {
	firstName: 'Imię',
	surname: 'Nazwisko',
	email: 'E-mail',
	phone: 'Numer telefonu',
	city: 'Miasto:',
	street: 'Ulica:',
	houseNr: 'Numer domu:',
	flatNr: 'Numer mieszkania:',
	postcode: 'Kod pocztowy:',
};

/** Fills the customer's fields; an empty value leaves the field empty. */
async function fillCustomer(user: User, values: CustomerValues): Promise<void> {
	const fields = keysOf(values).filter((field) => values[field] !== '');

	for (const field of fields) {
		if (field === 'city') {
			const cities = screen.getByRole('combobox', { name: LABELS.city });

			await user.selectOptions(cities, within(cities).getByRole('option', { name: values.city }));
		} else {
			await user.type(screen.getByLabelText(LABELS[field]), values[field]);
		}
	}
}

interface Rule {
	field: string;
	problem: string;
	values: CustomerValues;
	message: string;
}

const RULES: Rule[] = [
	{ field: 'first name', problem: 'missing', values: { ...CUSTOMER, firstName: '' }, message: 'Imię jest wymagane' },
	{
		field: 'first name',
		problem: 'longer than 32 characters',
		values: { ...CUSTOMER, firstName: 'a'.repeat(33) },
		message: 'Imię jest za długie. Może mieć maksymalnie 32 znaki',
	},
	{
		field: 'first name',
		problem: 'too short',
		values: { ...CUSTOMER, firstName: 'A' },
		message: 'Imię jest nieprawidłowe',
	},
	{ field: 'surname', problem: 'missing', values: { ...CUSTOMER, surname: '' }, message: 'Nazwisko jest wymagane' },
	{
		field: 'surname',
		problem: 'one with a digit',
		values: { ...CUSTOMER, surname: 'N0wak' },
		message: 'Nazwisko jest nieprawidłowe',
	},
	{ field: 'email', problem: 'missing', values: { ...CUSTOMER, email: '' }, message: 'Email jest wymagany' },
	{
		field: 'email',
		problem: 'without a domain',
		values: { ...CUSTOMER, email: 'anna@' },
		message: 'Email jest nieprawidłowy',
	},
	{
		field: 'phone number',
		problem: 'missing',
		values: { ...CUSTOMER, phone: '' },
		message: 'Numer telefonu jest wymagany',
	},
	{
		field: 'phone number',
		problem: 'too short',
		values: { ...CUSTOMER, phone: '12345' },
		message: 'Numer telefonu jest nieprawidłowy',
	},
	{ field: 'city', problem: 'not chosen', values: { ...CUSTOMER, city: '' }, message: 'Miasto jest wymagane' },
	{ field: 'street', problem: 'missing', values: { ...CUSTOMER, street: '' }, message: 'Nazwa ulicy jest wymagana' },
	{
		field: 'street',
		problem: 'too short',
		values: { ...CUSTOMER, street: 'Dł' },
		message: 'Nazwa ulicy jest nieprawidłowa',
	},
	{
		field: 'house number',
		problem: 'missing',
		values: { ...CUSTOMER, houseNr: '' },
		message: 'Numer domu jest wymagany',
	},
	{
		field: 'house number',
		problem: '0',
		values: { ...CUSTOMER, houseNr: '0' },
		message: 'Numer domu jest nieprawidłowy',
	},
	{
		field: 'flat number',
		problem: 'missing',
		values: { ...CUSTOMER, flatNr: '' },
		message: 'Numer mieszkania jest wymagany',
	},
	{
		field: 'flat number',
		problem: '0',
		values: { ...CUSTOMER, flatNr: '0' },
		message: 'Numer mieszkania jest nieprawidłowy',
	},
	{
		field: 'postcode',
		problem: 'missing',
		values: { ...CUSTOMER, postcode: '' },
		message: 'Kod pocztowy jest wymagany',
	},
	{
		field: 'postcode',
		problem: 'without the hyphen',
		values: { ...CUSTOMER, postcode: '31147' },
		message: 'Kod pocztowy jest nieprawidłowy',
	},
];

const FLOOR = 'Piętro (opcjonalne):';

/** Backend field names of an online order, with the label of the field that shows each one's message. */
const ONLINE_BACKEND_FIELDS: [string, string][] = [
	['name', LABELS.firstName],
	['phoneNr', LABELS.phone],
	['floor', FLOOR],
	['address.postcode', LABELS.postcode],
];

/** A new online order with the customer filled in and one dish; nothing sent yet. */
async function fillNewOnlineOrder(user: User, values: CustomerValues = CUSTOMER): Promise<FakeBackend> {
	const backend = await openNewOrder(user, 'online');

	backend.on('POST', VALIDATE).reply(200, null);
	await fillCustomer(user, values);
	await addDish(user, backend, '1', '2');

	return backend;
}

describe('Order details', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("shows an online order's customer and delivery address", async () => {
		const user = userEvent.setup();

		await openOnlineOrder(user);

		const cities = screen.getByRole('combobox', { name: 'Miasto:' });

		expect([
			valueOf('Imię'),
			valueOf('Nazwisko'),
			valueOf('E-mail'),
			valueOf('Numer telefonu'),
			within(cities).getByRole('option', { selected: true }).textContent?.trim(),
			valueOf('Ulica:'),
			valueOf('Numer domu:'),
			valueOf('Numer mieszkania:'),
			valueOf('Kod pocztowy:'),
		]).toEqual(['Jan', 'Kowalski', 'jan.kowalski@example.pl', '123456789', 'Kraków', 'Długa', '5', '2', '31-147']);
	});

	it("shows an online order's payment method and whether it is paid", async () => {
		const user = userEvent.setup();

		await openOnlineOrder(user, anOnlineOrderInfo({ paymentMethod: 'CARD', paid: true }));

		expect([shownUnder('Metoda płatności:'), shownUnder('Stan realizacji płatności:')]).toEqual([
			'Karta',
			'Zapłacone',
		]);
	});

	it("shows an online order's order and delivery times in Warsaw time", async () => {
		const user = userEvent.setup();

		await openOnlineOrder(
			user,
			anOnlineOrderInfo({ orderDate: '2026-07-14T17:30:00Z', deliveryDate: '2026-07-14T18:15:00Z' }),
		);

		expect([shownUnder('Data zamówienia:'), shownUnder('Data realizacji zamówienia:')]).toEqual([
			'14 lip 2026, 19:30',
			'14 lip 2026, 20:15',
		]);
	});

	it('shows "Brak" for an order not yet delivered', async () => {
		const user = userEvent.setup();

		await openOnlineOrder(user, anOnlineOrderInfo({ deliveryDate: null }));

		expect(shownUnder('Data realizacji zamówienia:')).toBe('Brak');
	});

	it("shows an online order's price, restaurant and dishes", async () => {
		const user = userEvent.setup();

		await openOnlineOrder(user);

		expect([shownUnder('Całkowity koszt zamówienia:'), shownUnder('Lokal zamówienia:')]).toEqual([
			'37,00 zł',
			'Kraków, ul. Floriańska',
		]);
		expect(dishRows()).toEqual([['Żurek', '2', '37,00 zł']]);
	});

	it('offers no saving for an existing online order', async () => {
		const user = userEvent.setup();

		await openOnlineOrder(user);

		expect(screen.queryByRole('heading', { name: 'Dane klienta' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Zapisz' })).not.toBeInTheDocument();
	});

	it('shows the floor of an online order that has one', async () => {
		const user = userEvent.setup();

		await openOnlineOrder(user, anOnlineOrderInfo({ floor: 3 }));

		expect(valueOf('Piętro (opcjonalne):')).toBe('3');
	});

	it("shows no options heading above an existing order's dishes", async () => {
		const user = userEvent.setup();

		await openOnlineOrder(user);

		const dishTable = within(screen.getAllByRole('table')[1]);

		expect(dishTable.queryByRole('columnheader', { name: 'Cena' })).toBeInTheDocument();
		expect(dishTable.queryByRole('columnheader', { name: 'Opcje' })).not.toBeInTheDocument();
	});

	it("shows a restaurant order's times in Warsaw time", async () => {
		const user = userEvent.setup();

		await openRestaurantOrder(user, aRestaurantOrderInfo({ orderDate: '2026-12-14T18:00:00Z' }));

		expect(shownUnder('Data zamówienia:')).toBe('14 gru 2026, 19:00');
	});

	it("shows a restaurant order's table and dishes", async () => {
		const user = userEvent.setup();

		await openRestaurantOrder(user);

		const tables = screen.getByRole('combobox', { name: 'Numer stolika:' });

		expect(within(tables).getByRole('option', { selected: true }).textContent?.trim()).toBe('Stolik nr 4');
		expect(dishRows()).toEqual([['Pierogi ruskie', '1', '24,00 zł']]);
	});

	it('keeps a new restaurant order empty when the order opened before it arrives after it', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();
		const earlier = backend.on('GET', '/order/info/2?type=RESTAURANT').replyLater(200, aRestaurantOrderInfo());

		await user.click(screen.getByRole('button', { name: 'Zobacz detale zamówienia 2' }));
		await user.click(screen.getByRole('button', { name: 'Dodaj nowe zamówienie na miejscu' }));
		earlier.release();
		await backend.settled();

		expect(screen.getByRole('combobox', { name: 'Numer stolika:' })).toHaveDisplayValue(/Wybierz numer stolika/);
		expect(dishRows()).toEqual([]);
	});

	it('checks a dish added to a restaurant order against the stock', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		backend.on('POST', VALIDATE).reply(200, null);

		await addDish(user, backend, '1', '2');

		expect(backend.requests('POST', VALIDATE).map((request) => request.body)).toEqual([ZUREK_TWICE]);
		expect(dishRows()).toEqual([
			['Pierogi ruskie', '1', '24,00 zł'],
			['Żurek', '2', '37,00 zł'],
		]);
	});

	it('sends only the newly added dishes when a restaurant order is saved', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('PATCH', UPDATE_RESTAURANT_ORDER).reply(200, null);

		await addDish(user, backend, '1', '2');
		await save(user, backend);

		expect(backend.requests('PATCH', UPDATE_RESTAURANT_ORDER).map((request) => request.body)).toEqual([
			{ tableId: 4, restaurantId: '1', orders: [ZUREK_TWICE], price: 37 },
		]);
	});

	it('confirms that a restaurant order was saved', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		backend.on('PATCH', UPDATE_RESTAURANT_ORDER).reply(200, null);

		await save(user, backend);

		expect(screen.queryByText('Zamówienie zostało zapisane', { selector: '[role=status]' })).toBeInTheDocument();
	});

	it('offers no changes to a completed restaurant order', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		backend
			.on('GET', '/order/info/3?type=RESTAURANT')
			.reply(200, aRestaurantOrderInfo({ id: 3, deliveryDate: '2026-12-14T19:00:00Z' }));

		await user.click(screen.getByRole('button', { name: 'Zobacz detale zamówienia 3' }));
		await backend.settled();

		expect(shownUnder('Data realizacji zamówienia:')).toBe('14 gru 2026, 20:00');
		expect(screen.queryByRole('button', { name: 'Zapisz' })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Dodaj' })).not.toBeInTheDocument();
	});

	it('locks the table of a completed restaurant order', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		backend
			.on('GET', '/order/info/3?type=RESTAURANT')
			.reply(200, aRestaurantOrderInfo({ id: 3, deliveryDate: '2026-12-14T19:00:00Z' }));

		await user.click(screen.getByRole('button', { name: 'Zobacz detale zamówienia 3' }));
		await backend.settled();

		expect(screen.getByRole('combobox', { name: 'Numer stolika:' })).toBeDisabled();
	});

	it('shows why the stock check refuses a dish', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		backend.on('POST', VALIDATE).reply(400, { message: 'test.noStock' });

		await addDish(user, backend, '1', '2');

		expect(screen.queryByText(NO_STOCK)).toBeInTheDocument();
	});

	it('shows a general message when the stock check refuses a dish without a reason', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		backend.on('POST', VALIDATE).reply(400, null);

		await addDish(user, backend, '1', '2');

		expect(screen.queryByText('Nie udało się dodać dania.')).toBeInTheDocument();
	});

	it('shows only the general message, not one under the dishes, when the stock check fails on the server', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		backend.on('POST', VALIDATE).reply(500, null);

		await addDish(user, backend, '1', '2');

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Nie udało się dodać dania.')).not.toBeInTheDocument();
	});

	it('adds a dish typed by its name', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		backend.on('POST', VALIDATE).reply(200, null);

		await addDish(user, backend, 'Żurek', '2');

		expect(backend.requests('POST', VALIDATE).map((request) => request.body)).toEqual([ZUREK_TWICE]);
	});

	it('says so and sends nothing when no dish has the typed name or id', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		await addDish(user, backend, 'Bigos', '2');

		expect(screen.queryByText('Nie znaleziono dania o podanej nazwie lub identyfikatorze.')).toBeInTheDocument();
		expect(backend.requests('POST', VALIDATE)).toEqual([]);
	});

	it('shows a message and sends nothing when a new restaurant order has no table', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);

		await addDish(user, backend, '1', '2');
		await save(user, backend);

		expect(screen.queryByText('Numer stolika jest wymagany')).toBeInTheDocument();
		expect(backend.requests('POST', ADD_RESTAURANT_ORDER)).toEqual([]);
	});

	it('shows a message and sends nothing when a new restaurant order has no dishes', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		await chooseTable(user, 'Stolik nr 2');
		await save(user, backend);

		expect(screen.queryByText('Lista zamówionych potraw nie może być pusta')).toBeInTheDocument();
		expect(backend.requests('POST', ADD_RESTAURANT_ORDER)).toEqual([]);
	});

	it('sends a new restaurant order with its table and dishes', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(200, null);

		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');
		await save(user, backend);

		expect(backend.requests('POST', ADD_RESTAURANT_ORDER).map((request) => request.body)).toEqual([
			{ tableId: 2, restaurantId: '1', orders: [ZUREK_TWICE], price: 37 },
		]);
	});

	it('sends the prices of a new restaurant order in whole grosze', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		backend.on('GET', '/menu/meal/all').reply(200, [
			{ id: 1, name: 'Żurek', price: 18.1 },
			{ id: 2, name: 'Sos', price: 1.1 },
		]);
		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(200, null);
		await user.click(screen.getByRole('button', { name: 'Dodaj nowe zamówienie na miejscu' }));
		await backend.settled();

		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '3');
		await addDish(user, backend, '2', '3');
		await save(user, backend);

		const soups = { dishId: 1, name: 'Żurek', amount: 3, price: 54.3 };
		const sauces = { dishId: 2, name: 'Sos', amount: 3, price: 3.3 };

		expect(backend.requests('POST', VALIDATE).map((request) => request.body)).toEqual([soups, sauces]);
		expect(backend.requests('POST', ADD_RESTAURANT_ORDER).map((request) => request.body)).toEqual([
			{ tableId: 2, restaurantId: '1', orders: [soups, sauces], price: 57.6 },
		]);
	});

	it('removes a dish from a new order', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		await addDish(user, backend, '1', '2');

		await user.click(screen.getByRole('button', { name: 'Usuń: Żurek' }));

		expect(dishRows()).toEqual([]);
	});

	it('shows the form error when the backend rejects a new restaurant order', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(404, { restaurantId: 'errors.restaurant.notFound' });

		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');
		await save(user, backend);

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
		expect(screen.queryByText('Zamówienie zostało zapisane')).not.toBeInTheDocument();
	});

	it("shows only the general message, not the form's error summary, when the server fails to save a new restaurant order", async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(500, aServerError());

		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');
		await save(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('empties the new restaurant order and keeps the confirmation once it is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(200, null);
		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');

		await save(user, backend);

		expect(dishRows()).toEqual([]);
		expect(screen.queryByText('Zamówienie zostało zapisane', { selector: '[role=status]' })).toBeInTheDocument();
	});

	it('creates nothing more when the emptied restaurant order is saved again', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(200, null);
		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');

		await save(user, backend);
		await save(user, backend);

		expect(backend.requests('POST', ADD_RESTAURANT_ORDER).length).toBe(1);
	});

	it('empties the new online order once it is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'online');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', RESERVE).reply(200, 15);
		await fillCustomer(user, CUSTOMER);
		await addDish(user, backend, '1', '2');

		await save(user, backend);

		expect([valueOf('Imię'), valueOf('Nazwisko')]).toEqual(['', '']);
		expect(dishRows()).toEqual([]);
		expect(shownUnder('Metoda płatności:')).toBe('Gotówka');
	});

	it('sends the dishes added to an existing restaurant order only once when it is saved twice', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('PATCH', UPDATE_RESTAURANT_ORDER).reply(200, null);
		await addDish(user, backend, '1', '2');

		await save(user, backend);
		await save(user, backend);

		expect(
			backend.requests('PATCH', UPDATE_RESTAURANT_ORDER).map((request) => fieldOf(request.body, 'orders')),
		).toEqual([[ZUREK_TWICE], []]);
	});

	it('loads the order list again after a new order is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(200, null);
		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');

		await save(user, backend);

		expect(backend.requests('POST', ORDER_LIST).length).toBe(2);
	});

	it('goes back to the first page, where the newest orders are, after a new order is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu', 25);

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(200, null);
		await user.click(pageEntry('2'));
		await backend.settled();
		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');

		await save(user, backend);

		expect(backend.requests('POST', ORDER_LIST).map(({ body }) => fieldOf(body, 'pageNr'))).toEqual([0, 1, 0]);
		expect(currentPage()).toBe('1');
	});

	it('stays on the page after a restaurant order is updated', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage(25);

		backend.on('GET', '/order/info/2?type=RESTAURANT').reply(200, aRestaurantOrderInfo());
		backend.on('PATCH', UPDATE_RESTAURANT_ORDER).reply(200, null);
		await user.click(pageEntry('2'));
		await backend.settled();
		await user.click(screen.getByRole('button', { name: 'Zobacz detale zamówienia 2' }));
		await backend.settled();

		await save(user, backend);

		expect(backend.requests('POST', ORDER_LIST).map(({ body }) => fieldOf(body, 'pageNr'))).toEqual([0, 1, 1]);
		expect(currentPage()).toBe('2');
	});

	it('loads the order list again after a restaurant order is updated', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		backend.on('PATCH', UPDATE_RESTAURANT_ORDER).reply(200, null);

		await save(user, backend);

		expect(backend.requests('POST', ORDER_LIST).length).toBe(2);
	});

	it('sends a restaurant order once when Zapisz is clicked twice in quick succession', async () => {
		const user = userEvent.setup({ delay: null });
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(200, null);
		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');

		await user.dblClick(screen.getByRole('button', { name: 'Zapisz' }));
		await backend.settled();

		expect(backend.requests('POST', ADD_RESTAURANT_ORDER).length).toBe(1);
	});

	it('starts a new online order paid in cash', async () => {
		const user = userEvent.setup();

		await openNewOrder(user, 'online');

		expect(shownUnder('Metoda płatności:')).toBe('Gotówka');
	});

	RULES.forEach((rule) => {
		it(`shows a message and sends nothing when a new online order's ${rule.field} is ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const backend = await openNewOrder(user, 'online');

			backend.on('POST', VALIDATE).reply(200, null);

			await fillCustomer(user, rule.values);
			await addDish(user, backend, '1', '2');
			await save(user, backend);

			expect(screen.queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', RESERVE)).toEqual([]);
		});
	});

	it('shows a message and sends nothing when a new online order has no dishes', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'online');

		await fillCustomer(user, CUSTOMER);
		await save(user, backend);

		expect(screen.queryByText('Lista zamówionych potraw nie może być pusta')).toBeInTheDocument();
		expect(backend.requests('POST', RESERVE)).toEqual([]);
	});

	it('sends a new online order with the customer, address, floor, dishes and payment method', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'online');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', RESERVE).reply(200, 15);

		await fillCustomer(user, CUSTOMER);
		await user.type(screen.getByLabelText('Piętro (opcjonalne):'), '3');
		await addDish(user, backend, '1', '2');
		await save(user, backend);

		expect(backend.requests('POST', RESERVE).map((request) => request.body)).toEqual([
			{
				name: 'Anna',
				surname: 'Nowak',
				phoneNr: '987654321',
				email: 'anna.nowak@example.pl',
				floor: 3,
				restaurantId: '1',
				orders: [ZUREK_TWICE],
				address: { city: 'Kraków', street: 'Długa', houseNr: '5', flatNr: '2', postcode: '31-147' },
				paymentMethod: 'CASH',
			},
		]);
	});

	it("shows the backend's message under the field it rejects in a new online order", async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'online');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', RESERVE).reply(400, { email: 'errors.email.tooLong' });

		await fillCustomer(user, CUSTOMER);
		await addDish(user, backend, '1', '2');
		await save(user, backend);

		expect(screen.queryByText('Podany email jest za długi')).toBeInTheDocument();
	});

	it('keeps a surname longer than allowed whole in a new online order instead of cutting it', async () => {
		const user = userEvent.setup();

		await openNewOrder(user, 'online');

		await user.type(screen.getByLabelText(LABELS.surname), 'b'.repeat(33));

		expect(screen.getByLabelText(LABELS.surname)).toHaveValue('b'.repeat(33));
	});

	it("marks every field of a new online order's customer but the floor as required", async () => {
		const user = userEvent.setup();

		await openNewOrder(user, 'online');

		const required = [...Object.values(LABELS), FLOOR].map((label) =>
			screen.getByLabelText(label).hasAttribute('required'),
		);

		expect(required).toEqual([true, true, true, true, true, true, true, true, true, false]);
	});

	it('shows the required-street message once an emptied street of a new online order is left', async () => {
		const user = userEvent.setup();

		await openNewOrder(user, 'online');

		await user.type(screen.getByLabelText(LABELS.street), 'D');
		await user.clear(screen.getByLabelText(LABELS.street));
		await user.tab();

		expect(fieldGroup(LABELS.street).queryByText('Nazwa ulicy jest wymagana')).toBeInTheDocument();
	});

	it('shows no message while the emptied street of a new online order still has the focus', async () => {
		const user = userEvent.setup();

		await openNewOrder(user, 'online');

		await user.type(screen.getByLabelText(LABELS.street), 'D');
		await user.clear(screen.getByLabelText(LABELS.street));

		expect(screen.queryByText('Nazwa ulicy jest wymagana')).not.toBeInTheDocument();
	});

	it("shows the form's error summary once an emptied field of a new online order is left", async () => {
		const user = userEvent.setup();

		await openNewOrder(user, 'online');

		await user.type(screen.getByLabelText(LABELS.street), 'D');
		await user.clear(screen.getByLabelText(LABELS.street));
		await user.tab();

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the first field with an error when a new online order is saved empty', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'online');

		await save(user, backend);

		expect(screen.getByLabelText(LABELS.firstName)).toHaveFocus();
	});

	it("puts the focus on the postcode when it is a new online order's only wrong field", async () => {
		const user = userEvent.setup();
		const backend = await fillNewOnlineOrder(user, { ...CUSTOMER, postcode: '31147' });

		await save(user, backend);

		expect(screen.getByLabelText(LABELS.postcode)).toHaveFocus();
	});

	it('disables Zapisz while a new online order is being saved', async () => {
		const user = userEvent.setup();
		const backend = await fillNewOnlineOrder(user);
		const answer = backend.on('POST', RESERVE).replyLater(200, 15);

		await save(user, backend);

		expect(screen.getByRole('button', { name: 'Zapisz' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it("shows the backend's message about refused dishes under the dishes of a new online order", async () => {
		const user = userEvent.setup();
		const backend = await fillNewOnlineOrder(user);

		backend.on('POST', RESERVE).reply(400, { orders: 'test.orderInvalid' });

		await save(user, backend);

		const message = screen.getByText('Zamówienie jest niepoprawne');
		const positionOfSubmit = message.compareDocumentPosition(screen.getByRole('button', { name: 'Zapisz' }));

		expect(positionOfSubmit).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	});

	it('names the sold-out dish of a refused order until that dish is removed', async () => {
		const user = userEvent.setup();
		const backend = await fillNewOnlineOrder(user);

		backend.on('POST', RESERVE).reply(400, { 'orders[0].dishId': 'errors.dish.soldOut' });
		await save(user, backend);

		const refusal = 'Żurek: Danie skończyło się. Proszę wybrać inny posiłek';
		const shownAfterSaving = screen.queryByText(refusal) !== null;

		await user.click(screen.getByRole('button', { name: 'Usuń: Żurek' }));

		expect([shownAfterSaving, screen.queryByText(refusal) !== null]).toEqual([true, false]);
	});

	ONLINE_BACKEND_FIELDS.forEach(([backendField, label]) => {
		it(`shows the backend's message about ${backendField} under its field in a new online order`, async () => {
			const user = userEvent.setup();
			const backend = await fillNewOnlineOrder(user);

			backend.on('POST', RESERVE).reply(400, { [backendField]: 'test.fieldRejected' });

			await save(user, backend);

			expect(fieldGroup(label).queryByText('Pole odrzucone przez serwer')).toBeInTheDocument();
		});
	});

	it("shows the backend's message about a field a new online order does not have under Zapisz", async () => {
		const user = userEvent.setup();
		const backend = await fillNewOnlineOrder(user);

		backend.on('POST', RESERVE).reply(400, { restaurantId: 'test.noRestaurant' });

		await save(user, backend);

		expect(screen.queryByText('Restauracja nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the error summary once the rejected field of a new online order is changed", async () => {
		const user = userEvent.setup();
		const backend = await fillNewOnlineOrder(user);

		backend.on('POST', RESERVE).reply(400, { email: 'errors.email.tooLong' });
		await save(user, backend);

		await user.type(screen.getByLabelText(LABELS.email), 'x');

		expect(screen.queryByText('Podany email jest za długi')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('sends a new online order again only once its rejected field is changed, putting the focus there until then', async () => {
		const user = userEvent.setup();
		const backend = await fillNewOnlineOrder(user);

		backend.on('POST', RESERVE).reply(400, { email: 'errors.email.tooLong' });
		await save(user, backend);

		await save(user, backend);

		expect(backend.requests('POST', RESERVE)).toHaveLength(1);
		expect(screen.getByLabelText(LABELS.email)).toHaveFocus();
	});

	it('puts the focus on the table when a new restaurant order is saved empty', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		await save(user, backend);

		expect(screen.getByRole('combobox', { name: 'Numer stolika:' })).toHaveFocus();
	});

	it("shows the backend's message about the table under the table of a new restaurant order", async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(400, { tableId: 'test.tableTaken' });

		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');
		await save(user, backend);

		expect(fieldGroup('Numer stolika:').queryByText('Stolik jest zajęty')).toBeInTheDocument();
	});

	it("shows the backend's message about a field a restaurant order does not have under Zapisz", async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(404, { restaurantId: 'errors.restaurant.notFound' });

		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');
		await save(user, backend);

		expect(screen.queryByText('Restauracja o podanym identyfikatorze nie istnieje')).toBeInTheDocument();
	});

	it('drops the error summary once the table the backend rejected is changed', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, null);
		backend.on('POST', ADD_RESTAURANT_ORDER).reply(400, { tableId: 'test.tableTaken' });
		await chooseTable(user, 'Stolik nr 2');
		await addDish(user, backend, '1', '2');
		await save(user, backend);

		await chooseTable(user, 'Stolik nr 3');

		expect(screen.queryByText('Stolik jest zajęty')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('shows no error summary when a dish typed in cannot be found, as only the dish row is wrong', async () => {
		const user = userEvent.setup();
		const backend = await openRestaurantOrder(user);

		await addDish(user, backend, 'Bigos', '2');

		expect(screen.queryByText('Nie znaleziono dania o podanej nazwie lub identyfikatorze.')).toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('says a new order has no dishes until one is added', async () => {
		const user = userEvent.setup();
		const backend = await openNewOrder(user, 'na miejscu');

		backend.on('POST', VALIDATE).reply(200, true);

		const before = screen.queryByText('Brak potraw w zamówieniu');

		await addDish(user, backend, '1', '2');

		expect(before).not.toBeNull();
		expect(screen.queryByText('Brak potraw w zamówieniu')).not.toBeInTheDocument();
	});

	it('does not say an order has no dishes while it is loading', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();
		const answer = backend.on('GET', '/order/info/2?type=RESTAURANT').replyLater(200, aRestaurantOrderInfo());

		await user.click(screen.getByRole('button', { name: 'Zobacz detale zamówienia 2' }));
		await backend.settled();

		expect(screen.queryByText('Brak potraw w zamówieniu')).not.toBeInTheDocument();

		answer.release();
		await backend.settled();
	});
});
