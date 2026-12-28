import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { anInvoice, anInvoiceShortInfo, theTaxRates } from '../../../../testing/builders/invoice';
import { aRestaurantShortInfo } from '../../../../testing/builders/restaurant-short-info';
import { aSession } from '../../../../testing/builders/session';
import { FakeBackend } from '../../../../testing/fake-backend';
import { currentPage, pageEntry } from '../../../../testing/pagination';
import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';
import { asInstance, fieldOf } from '../../../../testing/typed';
import { ADMIN_IN_KRAKOW, chooseGdansk, TWO_RESTAURANTS } from '../../../../testing/worker-restaurant';

type User = ReturnType<typeof userEvent.setup>;

const INVOICE_LIST = '/supply/invoice/list';
const OPEN_REQUEST = { restaurantId: '1', nr: '', sellerName: '', sortEvent: null };
const DATE_SORT = { column: 'date', direction: 0 };

async function openInvoicesPage(totalElements = 2): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/invoices', {
		session: aSession({ role: 'manager', restaurantId: '1' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('POST', INVOICE_LIST).reply(200, {
				totalElements,
				invoices: [
					anInvoiceShortInfo({ nr: 'FV/12/2026' }),
					anInvoiceShortInfo({
						nr: 'FV/11/2026',
						date: '2026-11-30',
						sellerName: 'Piekarnia Rogal',
						price: 120,
					}),
				],
			});
		},
	});

	backend.on('GET', '/supply/invoice/tax-types').reply(200, theTaxRates());
	backend.on('GET', '/supply/unit/').reply(200, [{ id: 1, name: 'kg' }]);
	backend.on('GET', '/menu/ingredient/map').reply(200, { 1: 'Mąka' });
	backend.on('GET', '/supply/invoice/?nr=FV/11/2026').reply(200, anInvoice({ nr: 'FV/11/2026' }));

	return backend;
}

function bodies(backend: FakeBackend): unknown[] {
	return backend.requests('POST', INVOICE_LIST).map((request) => request.body);
}

function lastBody(backend: FakeBackend): unknown {
	const all = bodies(backend);

	return all[all.length - 1];
}

async function goToPage(user: User, backend: FakeBackend, page: string): Promise<void> {
	await user.click(pageEntry(page));
	await backend.settled();
}

async function sortBy(user: User, backend: FakeBackend, column: string): Promise<void> {
	await user.click(screen.getByRole('columnheader', { name: column }));
	await backend.settled();
}

async function search(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Szukaj' }));
	await backend.settled();
}

async function reset(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Reset' }));
	await backend.settled();
}

function sortOf(column: string): string | null {
	return screen.getByRole('columnheader', { name: column }).getAttribute('aria-sort');
}

function invoiceNumberField(): string {
	return asInstance(screen.getByLabelText('Numer faktury'), HTMLInputElement).value;
}

describe('Invoices page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("names each invoice's actions after the invoice", async () => {
		await openInvoicesPage();

		expect(screen.queryByRole('button', { name: 'Zobacz detale faktury FV/11/2026' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Edytuj fakturę FV/11/2026' })).toBeInTheDocument();
	});

	it("names the issue-date filter's calendar button", async () => {
		await openInvoicesPage();

		expect(
			screen.queryByRole('button', { name: 'Wybierz datę wystawienia faktury do wyszukania' }),
		).toBeInTheDocument();
	});

	it('lists the invoices with their number, issue day, seller and gross price', async () => {
		await openInvoicesPage();

		const rows = ['FV/12/2026', 'FV/11/2026'].map((invoiceNr) => {
			const row = within(
				asInstance(screen.getByRole('rowheader', { name: invoiceNr }).closest('tr'), HTMLTableRowElement),
			);

			return [
				invoiceNr,
				...row
					.getAllByRole('cell')
					.slice(0, 3)
					.map((cell) => cell.textContent?.replace(/\s+/g, ' ').trim()),
			];
		});

		expect(rows).toEqual([
			['FV/12/2026', '14 grudnia 2026', 'Hurtownia Smak', '61,50 zł'],
			['FV/11/2026', '30 listopada 2026', 'Piekarnia Rogal', '120,00 zł'],
		]);
	});

	it("asks for the first page of the restaurant's invoices when it opens", async () => {
		const backend = await openInvoicesPage();

		expect(bodies(backend)).toEqual([{ ...OPEN_REQUEST, pageNr: 0 }]);
	});

	it('asks for the invoices of all restaurants when an admin sees all restaurants', async () => {
		const { backend } = await renderApp('/admin/invoices', {
			session: aSession({ role: 'admin', restaurantId: 'null' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
				replies.on('POST', INVOICE_LIST).reply(200, { totalElements: 0, invoices: [] });
			},
		});

		expect(bodies(backend)).toEqual([{ ...OPEN_REQUEST, restaurantId: null, pageNr: 0 }]);
	});

	it('searches by invoice number, issue day and seller', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await user.type(screen.getByPlaceholderText('Numer faktury'), 'FV/12');
		await user.type(screen.getByPlaceholderText('Data wystawienia faktury'), '2026-12-14');
		await user.type(screen.getByPlaceholderText('Nazwa sprzedawcy'), 'Smak');
		await search(user, backend);

		expect(lastBody(backend)).toEqual({
			restaurantId: '1',
			nr: 'FV/12',
			date: '2026-12-14',
			sellerName: 'Smak',
			sortEvent: null,
			pageNr: 0,
		});
	});

	it('loads the page chosen in the pagination', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(25);

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, pageNr: 1 });
		expect(currentPage()).toBe('2');
	});

	it('sorts by issue date ascending, then descending, then not at all', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await sortBy(user, backend, 'Data wystawienia');
		await sortBy(user, backend, 'Data wystawienia');
		await sortBy(user, backend, 'Data wystawienia');

		expect(bodies(backend).map((body) => fieldOf(body, 'sortEvent'))).toEqual([
			null,
			DATE_SORT,
			{ column: 'date', direction: 1 },
			{ column: 'date', direction: 2 },
		]);
	});

	it("clears the issue date's sort arrow when sorting by price", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await sortBy(user, backend, 'Data wystawienia');

		await sortBy(user, backend, 'Cena');

		expect(fieldOf(lastBody(backend), 'sortEvent')).toEqual({ column: 'price', direction: 0 });
		expect([sortOf('Data wystawienia'), sortOf('Cena')]).toEqual(['none', 'ascending']);
	});

	it('keeps the sort when another page is loaded', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(25);

		await sortBy(user, backend, 'Data wystawienia');

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, sortEvent: DATE_SORT, pageNr: 1 });
	});

	it('keeps the sort when searching', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await sortBy(user, backend, 'Data wystawienia');

		await search(user, backend);

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, sortEvent: DATE_SORT, pageNr: 0 });
	});

	it('goes back to the first page of the pagination after a search', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(25);

		await goToPage(user, backend, '2');

		await search(user, backend);

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, pageNr: 0 });
		expect(currentPage()).toBe('1');
	});

	it("stays on the search's first page when the answer for an earlier page arrives after it", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(25);

		const pageTwo = backend.on('POST', INVOICE_LIST).replyLater(200, { totalElements: 25, invoices: [] });

		await goToPage(user, backend, '2');
		await search(user, backend);
		pageTwo.release();
		await backend.settled();

		expect(currentPage()).toBe('1');
	});

	it("shows the search's results, not an earlier page's answer that arrives after them", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(25);
		const pageTwo = backend
			.on('POST', INVOICE_LIST)
			.replyLater(200, { totalElements: 25, invoices: [anInvoiceShortInfo({ nr: 'FV/99/2025' })] });

		await goToPage(user, backend, '2');
		await search(user, backend);
		pageTwo.release();
		await backend.settled();

		expect(screen.queryByRole('rowheader', { name: 'FV/12/2026' })).toBeInTheDocument();
		expect(screen.queryByRole('rowheader', { name: 'FV/99/2025' })).not.toBeInTheDocument();
	});

	it('goes back to the first page on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(25);

		await user.type(screen.getByPlaceholderText('Numer faktury'), 'FV/12');
		await goToPage(user, backend, '2');

		await reset(user, backend);

		expect(lastBody(backend)).toEqual({ ...OPEN_REQUEST, date: null, pageNr: 0 });
		expect(currentPage()).toBe('1');
	});

	it('stops sorting and clears the sort arrow on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await sortBy(user, backend, 'Data wystawienia');

		await reset(user, backend);

		expect(fieldOf(lastBody(backend), 'sortEvent')).toBeNull();
		expect(sortOf('Data wystawienia')).toBe('none');
	});

	it("opens an invoice's details from its view button", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await user.click(screen.getByRole('button', { name: 'Zobacz detale faktury FV/11/2026' }));
		await backend.settled();

		expect(invoiceNumberField()).toBe('FV/11/2026');
	});

	it('opens an invoice for editing from its edit button', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await user.click(screen.getByRole('button', { name: 'Edytuj fakturę FV/11/2026' }));
		await backend.settled();

		expect(invoiceNumberField()).toBe('FV/11/2026');
	});

	it('closes the invoice details and keeps the list', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await user.click(screen.getByRole('button', { name: 'Edytuj fakturę FV/11/2026' }));
		await backend.settled();

		await user.click(screen.getByRole('button', { name: 'Zamknij detale faktury' }));

		expect(screen.queryByRole('heading', { name: 'Detale faktury' })).not.toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: 'Lista faktur' })).toBeInTheDocument();
	});

	it('asks for the invoices again for the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/invoices', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('POST', INVOICE_LIST).reply(200, { totalElements: 0, invoices: [] });
			},
		});

		await chooseGdansk(user, backend);

		expect(bodies(backend).map((body) => fieldOf(body, 'restaurantId'))).toEqual(['1', '2']);
	});

	it('starts again at the first page for the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/invoices', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('POST', INVOICE_LIST).reply(200, { totalElements: 25, invoices: [] });
			},
		});

		await goToPage(user, backend, '2');
		await chooseGdansk(user, backend);

		expect([lastBody(backend), currentPage()]).toEqual([{ ...OPEN_REQUEST, restaurantId: '2', pageNr: 0 }, '1']);
	});

	it('closes the open invoice details when an admin chooses another restaurant', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/invoices', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('POST', INVOICE_LIST).reply(200, { totalElements: 0, invoices: [] });
				replies.on('GET', '/menu/ingredient/map').reply(200, {});
				replies.on('GET', '/supply/invoice/tax-types').reply(200, theTaxRates());
				replies.on('GET', '/supply/unit/').reply(200, []);
			},
		});

		await user.click(screen.getByRole('button', { name: 'Dodaj nową fakturę' }));
		await backend.settled();
		await chooseGdansk(user, backend);

		expect(screen.queryByRole('heading', { name: 'Detale faktury' })).not.toBeInTheDocument();
	});

	it('says there are no invoices and how to add one when the list is empty', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('POST', INVOICE_LIST).reply(200, { totalElements: 0, invoices: [] });
		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(screen.queryByText('Brak faktur')).toBeInTheDocument();
		expect(screen.queryByText('Nową pozycję dodasz przyciskiem „Dodaj nową fakturę”.')).toBeInTheDocument();
		expect(screen.queryByLabelText('Previous')).not.toBeInTheDocument();
	});

	it('says when no invoices match the filters, and clears the filters', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('POST', INVOICE_LIST).reply(200, { totalElements: 0, invoices: [] });
		await user.type(screen.getByPlaceholderText('Numer faktury'), 'FV/99');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		const message = screen.queryByText('Żadna faktura nie pasuje do filtrów');

		backend
			.on('POST', INVOICE_LIST)
			.reply(200, { totalElements: 1, invoices: [anInvoiceShortInfo({ nr: 'FV/12/2026' })] });
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
		await backend.settled();

		expect(message).not.toBeNull();
		expect(message).not.toBeInTheDocument();
		expect(screen.getByPlaceholderText('Numer faktury')).toHaveDisplayValue('');
		expect(screen.queryByRole('row', { name: /FV\/12\/2026/ })).toBeInTheDocument();
	});
});
