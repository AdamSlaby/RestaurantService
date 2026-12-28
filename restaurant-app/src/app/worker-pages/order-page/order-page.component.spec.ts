import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { anOnlineOrderInfo, anOrderShortInfo, aRestaurantOrderInfo } from '../../../testing/builders/order';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { currentPage, pageEntry } from '../../../testing/pagination';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { asInstance, fieldOf } from '../../../testing/typed';
import { ADMIN_IN_KRAKOW, chooseGdansk, TWO_RESTAURANTS } from '../../../testing/worker-restaurant';

type User = ReturnType<typeof userEvent.setup>;

const ORDER_LIST = '/order/list';
const ONLINE_ORDER = anOrderShortInfo({ id: 1, type: 'ONLINE' });
const RESTAURANT_ORDER = anOrderShortInfo({ id: 2, type: 'RESTAURANT', price: 24, orderDate: '2026-12-14T18:00:00Z' });
const COMPLETED_ORDER = anOrderShortInfo({
	id: 3,
	type: 'RESTAURANT',
	price: 50,
	orderDate: '2026-07-13T10:00:00Z',
	completed: true,
});

const OPEN_REQUEST = { restaurantId: '1', isCompleted: null, type: 'ONLINE', sortEvent: null };
const DATE_SORT = { column: 'orderDate', direction: 0 };

async function openOrdersPage(totalElements = 3): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/orders', {
		session: aSession({ role: 'manager', restaurantId: '1' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies
				.on('POST', ORDER_LIST)
				.reply(200, { totalElements, orders: [ONLINE_ORDER, RESTAURANT_ORDER, COMPLETED_ORDER] });
		},
	});

	backend.on('GET', '/menu/meal/all').reply(200, [
		{ id: 1, name: 'Żurek', price: 18.5 },
		{ id: 2, name: 'Pierogi ruskie', price: 24 },
	]);
	backend.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo());
	backend.on('GET', '/restaurant/tables/1').reply(200, [1, 2, 3, 4]);
	backend.on('GET', '/order/info/1?type=ONLINE').reply(200, anOnlineOrderInfo());
	backend.on('GET', '/order/info/2?type=RESTAURANT').reply(200, aRestaurantOrderInfo());

	return backend;
}

async function openOrder(user: User, backend: FakeBackend, id: number): Promise<void> {
	await user.click(screen.getByRole('button', { name: `Zobacz detale zamówienia ${id}` }));
	await backend.settled();
}

async function openNewRestaurantOrder(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Dodaj nowe zamówienie na miejscu' }));
	await backend.settled();
}

function bodies(backend: FakeBackend): unknown[] {
	return backend.requests('POST', ORDER_LIST).map((request) => request.body);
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
	await user.click(screen.getByRole('columnheader', { name: 'Data zamówienia' }));
	await backend.settled();
}

async function search(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Szukaj' }));
	await backend.settled();
}

async function choose(user: User, listName: string, option: string): Promise<void> {
	const list = screen.getByRole('combobox', { name: listName });

	await user.selectOptions(list, within(list).getByRole('option', { name: option }));
}

function chosenTable(): string | undefined {
	return asInstance(
		screen.getByRole('combobox', { name: 'Numer stolika:' }),
		HTMLSelectElement,
	).selectedOptions[0]?.textContent?.trim();
}

async function openOrdersPageForAllRestaurants(): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/orders', {
		session: aSession({ role: 'admin', restaurantId: 'null' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('POST', ORDER_LIST).reply(200, { totalElements: 0, orders: [] });
		},
	});

	return backend;
}

describe('Worker orders page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('asks for the orders of all restaurants when an admin sees all restaurants', async () => {
		const backend = await openOrdersPageForAllRestaurants();

		expect(bodies(backend)).toEqual([{ ...OPEN_REQUEST, restaurantId: null, pageNr: 0 }]);
	});

	it('offers no new orders until an admin seeing all restaurants chooses one', async () => {
		await openOrdersPageForAllRestaurants();

		expect([
			asInstance(screen.getByRole('button', { name: 'Dodaj nowe zamówienie online' }), HTMLButtonElement)
				.disabled,
			asInstance(screen.getByRole('button', { name: 'Dodaj nowe zamówienie na miejscu' }), HTMLButtonElement)
				.disabled,
		]).toEqual([true, true]);
		expect(screen.queryByText('Wybierz restaurację z listy u góry, aby dodać zamówienie.')).toBeInTheDocument();
	});

	it('offers new orders when a restaurant is chosen', async () => {
		await openOrdersPage();

		expect(
			asInstance(screen.getByRole('button', { name: 'Dodaj nowe zamówienie online' }), HTMLButtonElement)
				.disabled,
		).toBe(false);
	});

	it("names each order's actions after the order", async () => {
		await openOrdersPage();

		expect(screen.queryByRole('button', { name: 'Zobacz detale zamówienia 1' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Edytuj zamówienie 1' })).toBeInTheDocument();
	});

	it('names the order type and completion filters', async () => {
		await openOrdersPage();

		expect(screen.queryByRole('combobox', { name: 'Typ zamówienia' })).toBeInTheDocument();
		expect(screen.queryByRole('combobox', { name: 'Stan realizacji' })).toBeInTheDocument();
	});

	it("names the order-date filter's calendar button", async () => {
		await openOrdersPage();

		expect(screen.queryByRole('button', { name: 'Wybierz datę złożenia zamówienia' })).toBeInTheDocument();
	});

	it('names the button that closes the order details', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await openOrder(user, backend, 1);

		expect(screen.queryByRole('button', { name: 'Zamknij detale zamówienia' })).toBeInTheDocument();
	});

	it("names an online order's city list by its label", async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await openOrder(user, backend, 1);

		expect(screen.queryByRole('combobox', { name: 'Miasto:' })).toBeInTheDocument();
	});

	it("names a restaurant order's table list by its label", async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await openOrder(user, backend, 2);

		expect(screen.queryByRole('combobox', { name: 'Numer stolika:' })).toBeInTheDocument();
	});

	it("names a new order's dish remove button after the dish", async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		backend.on('POST', '/menu/meal/valid/1').reply(200, null);
		await openNewRestaurantOrder(user, backend);

		await user.type(screen.getByPlaceholderText('Wpisz nazwę posiłku'), '1');
		await user.type(screen.getByPlaceholderText('Wpisz ilość'), '2');
		await user.click(screen.getByRole('button', { name: 'Dodaj' }));
		await backend.settled();

		expect(screen.queryByRole('button', { name: 'Usuń: Żurek' })).toBeInTheDocument();
	});

	it('empties the new-order form at once when a new order is started after viewing one', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await openOrder(user, backend, 2);

		await user.click(screen.getByRole('button', { name: 'Dodaj nowe zamówienie na miejscu' }));

		expect(chosenTable()).toBe('Wybierz numer stolika');
		expect(within(screen.getAllByRole('table')[1]).queryByText('Pierogi ruskie')).not.toBeInTheDocument();
	});

	it('lists the orders with their type, price, Warsaw order time and completion', async () => {
		await openOrdersPage();

		const rows = ['1', '3'].map((id) => {
			const row = within(
				asInstance(screen.getByRole('rowheader', { name: id }).closest('tr'), HTMLTableRowElement),
			);

			return row
				.getAllByRole('cell')
				.slice(0, 4)
				.map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim());
		});

		expect(rows).toEqual([
			['Online', '37,00 zł', '14 gru 2026, 18:30', 'NIE'],
			['W restauracji', '50,00 zł', '13 lip 2026, 12:00', 'TAK'],
		]);
	});

	it('offers editing only for orders not yet completed', async () => {
		await openOrdersPage();

		expect(screen.queryByRole('button', { name: 'Edytuj zamówienie 2' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Edytuj zamówienie 3' })).not.toBeInTheDocument();
	});

	it("asks for the first page of the restaurant's online orders when it opens", async () => {
		const backend = await openOrdersPage();

		expect(bodies(backend)).toEqual([{ ...OPEN_REQUEST, pageNr: 0 }]);
	});

	it('searches by order id, type, completion and order day', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await user.type(screen.getByPlaceholderText('Identyfikator zamówienia'), '12');
		await choose(user, 'Typ zamówienia', 'Na miejscu');
		await choose(user, 'Stan realizacji', 'Zrealizowane');
		await user.type(screen.getByPlaceholderText('Data złożenia zamówienia'), '2026-12-14');
		await search(user, backend);

		expect(lastBody(backend)).toEqual({
			restaurantId: '1',
			orderId: 12,
			isCompleted: true,
			orderDate: '2026-12-14',
			type: 'RESTAURANT',
			sortEvent: null,
			pageNr: 0,
		});
	});

	it('loads the page chosen in the pagination', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage(25);

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, pageNr: 1 });
		expect(currentPage()).toBe('2');
	});

	it('sorts by order time ascending, then descending, then not at all', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await sortByDate(user, backend);
		await sortByDate(user, backend);
		await sortByDate(user, backend);

		expect(bodies(backend).map((body) => fieldOf(body, 'sortEvent'))).toEqual([
			null,
			DATE_SORT,
			{ column: 'orderDate', direction: 1 },
			{ column: 'orderDate', direction: 2 },
		]);
	});

	it('keeps the sort when another page is loaded', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage(25);

		await sortByDate(user, backend);

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, sortEvent: DATE_SORT, pageNr: 1 });
	});

	it('keeps the sort when searching', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await sortByDate(user, backend);

		await search(user, backend);

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, sortEvent: DATE_SORT, pageNr: 0 });
	});

	it('goes back to the first page of the pagination after a search', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage(25);

		await goToPage(user, backend, '2');

		await search(user, backend);

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, pageNr: 0 });
		expect(currentPage()).toBe('1');
	});

	it("stays on the search's first page when the answer for an earlier page arrives after it", async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage(25);

		const pageTwo = backend.on('POST', ORDER_LIST).replyLater(200, { totalElements: 25, orders: [] });

		await goToPage(user, backend, '2');
		await search(user, backend);
		pageTwo.release();
		await backend.settled();

		expect(currentPage()).toBe('1');
	});

	it("shows the search's results, not an earlier page's answer that arrives after them", async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage(25);
		const pageTwo = backend
			.on('POST', ORDER_LIST)
			.replyLater(200, { totalElements: 25, orders: [anOrderShortInfo({ id: 9 })] });

		await goToPage(user, backend, '2');
		await search(user, backend);
		pageTwo.release();
		await backend.settled();

		expect(screen.queryByRole('button', { name: 'Zobacz detale zamówienia 1' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Zobacz detale zamówienia 9' })).not.toBeInTheDocument();
	});

	it('goes back to the first page on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage(25);

		await user.type(screen.getByPlaceholderText('Identyfikator zamówienia'), '12');
		await goToPage(user, backend, '2');

		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, orderId: null, orderDate: null, pageNr: 0 });
		expect(currentPage()).toBe('1');
	});

	it('keeps the chosen order type on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await choose(user, 'Typ zamówienia', 'Na miejscu');
		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({
			...OPEN_REQUEST,
			type: 'RESTAURANT',
			orderId: null,
			orderDate: null,
			pageNr: 0,
		});
	});

	it('stops sorting and clears the sort arrow on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await sortByDate(user, backend);

		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(fieldOf(lastBody(backend), 'sortEvent')).toBeNull();
		expect(screen.getByRole('columnheader', { name: 'Data zamówienia' }).getAttribute('aria-sort')).toBe('none');
	});

	it("opens an order's details from its row", async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await openOrder(user, backend, 1);

		expect(screen.queryByRole('heading', { name: 'Dane klienta' })).toBeInTheDocument();
	});

	it('closes the order details and keeps the list', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		await openOrder(user, backend, 1);

		await user.click(screen.getByRole('button', { name: 'Zamknij detale zamówienia' }));

		expect(screen.queryByRole('heading', { name: 'Dane klienta' })).not.toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: 'Lista dokonanych zamówień' })).toBeInTheDocument();
	});

	it('asks for the orders again for the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/orders', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('POST', ORDER_LIST).reply(200, { totalElements: 0, orders: [] });
			},
		});

		await chooseGdansk(user, backend);

		expect(bodies(backend).map((body) => fieldOf(body, 'restaurantId'))).toEqual(['1', '2']);
	});

	it('starts again at the first page for the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/orders', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('POST', ORDER_LIST).reply(200, { totalElements: 25, orders: [] });
			},
		});

		await goToPage(user, backend, '2');
		await chooseGdansk(user, backend);

		expect([lastBody(backend), currentPage()]).toEqual([{ ...OPEN_REQUEST, restaurantId: '2', pageNr: 0 }, '1']);
	});

	it('closes the open order details when an admin chooses another restaurant', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/orders', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('POST', ORDER_LIST).reply(200, { totalElements: 0, orders: [] });
				replies.on('GET', '/menu/meal/all').reply(200, []);
				replies.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo());
				replies.on('GET', '/restaurant/tables/1').reply(200, [1]);
			},
		});

		await openNewRestaurantOrder(user, backend);
		await chooseGdansk(user, backend);

		expect(screen.queryByRole('heading', { name: 'Detale zamówienia', level: 4 })).not.toBeInTheDocument();
	});

	it('says there are no orders and how to add one when the list is empty', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		backend.on('POST', ORDER_LIST).reply(200, { totalElements: 0, orders: [] });
		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(screen.queryByText('Brak zamówień tego typu')).toBeInTheDocument();
		expect(
			screen.queryByText('Nową pozycję dodasz przyciskiem „Dodaj nowe zamówienie online”.'),
		).toBeInTheDocument();
		expect(screen.queryByLabelText('Previous')).not.toBeInTheDocument();
	});

	it('says when no orders match the filters, and clears the filters', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		backend.on('POST', ORDER_LIST).reply(200, { totalElements: 0, orders: [] });
		await user.type(screen.getByPlaceholderText('Identyfikator zamówienia'), '99');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		const message = screen.queryByText('Żadne zamówienie nie pasuje do filtrów');

		backend.on('POST', ORDER_LIST).reply(200, { totalElements: 1, orders: [ONLINE_ORDER] });
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
		await backend.settled();

		expect(message).not.toBeNull();
		expect(message).not.toBeInTheDocument();
		expect(screen.getByPlaceholderText('Identyfikator zamówienia')).toHaveDisplayValue('');
		expect(screen.queryByRole('row', { name: /^1 / })).toBeInTheDocument();
	});

	it('names the button of the order type the empty list shows', async () => {
		const user = userEvent.setup();
		const backend = await openOrdersPage();

		backend.on('POST', ORDER_LIST).reply(200, { totalElements: 0, orders: [] });
		await user.selectOptions(screen.getByRole('combobox', { name: 'Typ zamówienia' }), 'Na miejscu');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(
			screen.queryByText('Nową pozycję dodasz przyciskiem „Dodaj nowe zamówienie na miejscu”.'),
		).toBeInTheDocument();
	});

	it('gives no hint to add an order while no restaurant is chosen', async () => {
		await renderApp('/admin/orders', {
			session: aSession({ role: 'admin', restaurantId: 'null' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('POST', ORDER_LIST).reply(200, { totalElements: 0, orders: [] });
			},
		});

		expect(screen.queryByText('Brak zamówień tego typu')).toBeInTheDocument();
		expect(screen.queryByText(/Nową pozycję dodasz/)).not.toBeInTheDocument();
	});
});
