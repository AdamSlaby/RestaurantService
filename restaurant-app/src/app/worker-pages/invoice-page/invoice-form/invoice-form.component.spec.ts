import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {
	aGood,
	anInvoice,
	anInvoiceShortInfo,
	InvoiceViewReply,
	theTaxRates,
} from '../../../../testing/builders/invoice';
import { aRestaurantShortInfo } from '../../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../../testing/builders/server-error';
import { aSession, StoredSession } from '../../../../testing/builders/session';
import { FakeBackend } from '../../../../testing/fake-backend';
import { currentPage, pageEntry } from '../../../../testing/pagination';
import { Queries } from '../../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';
import { switchToEnglish } from '../../../../testing/switch-language';
import { asInstance, fieldOf, keysOf } from '../../../../testing/typed';
import { SavedInvoice } from '../../../model/invoice/saved-invoice';

type User = ReturnType<typeof userEvent.setup>;

const INVOICE_NR = 'FV/12/2026';
const OTHER_NR = 'FV/11/2026';
const INVOICE = `/supply/invoice/?nr=${INVOICE_NR}`;
const ADD_INVOICE = '/supply/invoice/';
const INVOICE_LIST = '/supply/invoice/list';
const MANAGER = aSession({ role: 'manager', restaurantId: '1' });

const FLOUR = {
	ingredientId: 1,
	quantity: 10,
	unitId: 1,
	unitNetPrice: 3,
	discount: 0,
	netPrice: 30,
	taxType: 'C',
	taxPrice: 1.5,
};
const POTATOES = {
	ingredientId: 2,
	quantity: 20,
	unitId: 2,
	unitNetPrice: 1.5,
	discount: 2,
	netPrice: 28,
	taxType: 'B',
	taxPrice: 2.24,
};
const ACCEPTED: SavedInvoice = { goodsWithDifferentTax: [] };
const SELLER_ADDRESS = { city: 'Wieliczka', street: 'Długa', houseNr: '5', flatNr: '2', postcode: '32-020' };
const BUYER_ADDRESS = { city: 'Kraków', street: 'Floriańska', houseNr: '10', flatNr: '1', postcode: '31-019' };

const SAVED_INVOICE = {
	nr: INVOICE_NR,
	restaurantId: 1,
	date: '2026-12-14',
	sellerName: 'Hurtownia Smak',
	buyerName: 'Restauracja Floriańska',
	sellerAddress: SELLER_ADDRESS,
	buyerAddress: BUYER_ADDRESS,
	sellerNip: '1234563218',
	buyerNip: '5260250274',
	completionDate: '2026-12-15',
	price: 61.5,
	goods: [FLOUR, POTATOES],
};

function anInvoiceWithTwoGoods(overrides: Partial<InvoiceViewReply> = {}): InvoiceViewReply {
	return anInvoice({
		nr: INVOICE_NR,
		goods: [aGood({ id: 1, ...FLOUR, taxType: 'C' }), aGood({ id: 2, ...POTATOES, taxType: 'B' })],
		...overrides,
	});
}

async function openInvoicesPage(
	session: StoredSession = MANAGER,
	invoice = anInvoiceWithTwoGoods(),
	totalElements = 2,
): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/invoices', {
		session,
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('POST', INVOICE_LIST).reply(200, {
				totalElements,
				invoices: [
					anInvoiceShortInfo({ nr: INVOICE_NR }),
					anInvoiceShortInfo({
						nr: OTHER_NR,
						date: '2026-11-30',
						sellerName: 'Piekarnia Rogal',
						price: 120,
					}),
				],
			});
		},
	});

	backend.on('GET', '/supply/invoice/tax-types').reply(200, theTaxRates());
	backend.on('GET', '/supply/unit/').reply(200, [
		{ id: 1, name: 'kg' },
		{ id: 2, name: 'szt' },
	]);
	backend.on('GET', '/menu/ingredient/map').reply(200, { 1: 'Mąka', 2: 'Ziemniaki' });
	backend.on('GET', INVOICE).reply(200, invoice);
	backend.on('GET', `/supply/invoice/?nr=${OTHER_NR}`).reply(
		200,
		anInvoice({
			nr: OTHER_NR,
			date: '2026-11-30',
			sellerName: 'Piekarnia Rogal',
			price: 120,
			goods: [aGood()],
		}),
	);

	return backend;
}

function differentTax(goods: string): string {
	return `Kwota VAT inna niż wynika ze stawki: ${goods}. Sprawdź ją z fakturą sprzedawcy.`;
}

async function openInvoice(user: User, backend: FakeBackend, invoiceNr = INVOICE_NR): Promise<void> {
	await user.click(screen.getByRole('button', { name: `Edytuj fakturę ${invoiceNr}` }));
	await backend.settled();
}

async function openNewInvoice(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Dodaj nową fakturę' }));
	await backend.settled();
}

async function save(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Zapisz' }));
	await backend.settled();
}

function savedBodies(backend: FakeBackend, method: 'POST' | 'PUT' = 'PUT', path = INVOICE): unknown[] {
	return backend.requests(method, path).map((request) => request.body);
}

function valueOf(role: 'combobox' | 'spinbutton', name: string): string {
	return asInstance(screen.getByRole(role, { name }), HTMLInputElement).value;
}

function chosenIn(name: string): string | undefined {
	return within(screen.getByRole('combobox', { name })).getByRole('option', { selected: true }).textContent?.trim();
}

function shown(field: HTMLElement): string | undefined {
	return field instanceof HTMLSelectElement
		? field.selectedOptions[0]?.textContent?.trim()
		: asInstance(field, HTMLInputElement).value;
}

async function replace(user: User, field: HTMLElement, value: string): Promise<void> {
	await user.clear(field);
	await user.type(field, value);
}

async function choose(user: User, listName: string, option: string): Promise<void> {
	const list = screen.getByRole('combobox', { name: listName });

	await user.selectOptions(list, within(list).getByRole('option', { name: option }));
}

interface GoodValues {
	ingredient: string;
	quantity: string;
	unit: string;
	unitNetPrice: string;
	discount: string;
	netPrice: string;
	taxType: string;
}

const NEW_FLOUR: GoodValues = {
	ingredient: 'Mąka',
	quantity: '10',
	unit: 'kg',
	unitNetPrice: '3',
	discount: '0',
	netPrice: '30',
	taxType: 'C',
};

/** Adds a good with "Dodaj nowy towar" and fills it in; `goodNumber` is its number on the invoice, an empty tax type is left unchosen. */
async function addGood(user: User, goodNumber: number, values: GoodValues): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Dodaj nowy towar' }));
	await user.type(screen.getByRole('combobox', { name: `Nazwa towaru ${goodNumber}` }), values.ingredient);
	await replace(user, screen.getByRole('spinbutton', { name: `Ilość towaru ${goodNumber}` }), values.quantity);
	await choose(user, `Jednostka miary towaru ${goodNumber}`, values.unit);
	await replace(
		user,
		screen.getByRole('spinbutton', { name: `Cena jednostkowa towaru netto ${goodNumber}` }),
		values.unitNetPrice,
	);
	await replace(user, screen.getByRole('spinbutton', { name: `Rabat towaru ${goodNumber}` }), values.discount);
	await replace(user, screen.getByRole('spinbutton', { name: `Cena netto towaru ${goodNumber}` }), values.netPrice);

	if (values.taxType !== '') {
		await choose(user, `Typ opodatkowania towaru ${goodNumber}`, values.taxType);
	}
}

interface InvoiceValues {
	nr: string;
	date: string;
	completionDate: string;
	price: string;
	sellerName: string;
	sellerNip: string;
	sellerCity: string;
	sellerStreet: string;
	sellerHouseNr: string;
	sellerFlatNr: string;
	sellerPostcode: string;
	buyerName: string;
	buyerNip: string;
	buyerCity: string;
	buyerStreet: string;
	buyerHouseNr: string;
	buyerFlatNr: string;
	buyerPostcode: string;
}

const NEW_INVOICE: InvoiceValues = {
	nr: 'FV/1/2027',
	date: '2026-12-14',
	completionDate: '2026-12-15',
	price: '61.5',
	sellerName: 'Hurtownia Smak',
	sellerNip: '1234563218',
	sellerCity: 'Wieliczka',
	sellerStreet: 'Długa',
	sellerHouseNr: '5',
	sellerFlatNr: '2',
	sellerPostcode: '32-020',
	buyerName: 'Restauracja Floriańska',
	buyerNip: '5260250274',
	buyerCity: 'Kraków',
	buyerStreet: 'Floriańska',
	buyerHouseNr: '10',
	buyerFlatNr: '1',
	buyerPostcode: '31-019',
};

/** Each field's visible label and, for labels the seller and the buyer share, which of the two. */
const FIELDS: Record<keyof InvoiceValues, [string, number]> = {
	nr: ['Numer faktury', 0],
	date: ['Data wystawienia faktury', 0],
	completionDate: ['Data realizacji faktury', 0],
	price: ['Cena brutto faktury', 0],
	sellerName: ['Nazwa sprzedawcy', 0],
	sellerNip: ['Numer NIP sprzedawcy', 0],
	sellerCity: ['Miasto', 0],
	sellerStreet: ['Ulica:', 0],
	sellerHouseNr: ['Numer domu:', 0],
	sellerFlatNr: ['Numer mieszkania:', 0],
	sellerPostcode: ['Kod pocztowy:', 0],
	buyerName: ['Nazwa kupca', 0],
	buyerNip: ['Numer NIP kupca', 0],
	buyerCity: ['Miasto', 1],
	buyerStreet: ['Ulica:', 1],
	buyerHouseNr: ['Numer domu:', 1],
	buyerFlatNr: ['Numer mieszkania:', 1],
	buyerPostcode: ['Kod pocztowy:', 1],
};

function field(name: keyof InvoiceValues): HTMLInputElement {
	const [label, index] = FIELDS[name];

	return asInstance(screen.getAllByLabelText(label)[index], HTMLInputElement);
}

/** Fills the invoice's own fields; an empty value leaves the field empty. */
async function fillInvoice(user: User, values: InvoiceValues): Promise<void> {
	const names = keysOf(values).filter((name) => values[name] !== '');

	for (const name of names) {
		await user.type(field(name), values[name]);
	}
}

async function fillNewInvoice(user: User, backend: FakeBackend): Promise<void> {
	await openNewInvoice(user, backend);
	await fillInvoice(user, NEW_INVOICE);
	await addGood(user, 1, NEW_FLOUR);
}

interface Rule {
	field: string;
	problem: string;
	values: InvoiceValues;
	message: string;
}

function partyRules(party: 'seller' | 'buyer', nipRequired: string, nipInvalid: string, nameRequired: string): Rule[] {
	const rule = (field: string, problem: string, name: keyof InvoiceValues, value: string, message: string): Rule => ({
		field: `${party}'s ${field}`,
		problem,
		values: { ...NEW_INVOICE, [name]: value },
		message,
	});

	return [
		rule('name', 'missing', `${party}Name`, '', nameRequired),
		rule('NIP', 'missing', `${party}Nip`, '', nipRequired),
		rule('NIP', 'nine digits', `${party}Nip`, '123456321', nipInvalid),
		rule('city', 'missing', `${party}City`, '', 'Miasto jest wymagane'),
		rule('city', 'one with a digit', `${party}City`, 'Kraków2', 'Miasto jest nieprawidłowe'),
		rule('street', 'missing', `${party}Street`, '', 'Nazwa ulicy jest wymagana'),
		rule('street', 'too short', `${party}Street`, 'Dł', 'Nazwa ulicy jest nieprawidłowa'),
		rule('house number', 'missing', `${party}HouseNr`, '', 'Numer domu jest wymagany'),
		rule('house number', '0', `${party}HouseNr`, '0', 'Numer domu jest nieprawidłowy'),
		rule('flat number', 'missing', `${party}FlatNr`, '', 'Numer mieszkania jest wymagany'),
		rule('flat number', '0', `${party}FlatNr`, '0', 'Numer mieszkania jest nieprawidłowy'),
		rule('postcode', 'missing', `${party}Postcode`, '', 'Kod pocztowy jest wymagany'),
		rule('postcode', 'without the hyphen', `${party}Postcode`, '31147', 'Kod pocztowy jest nieprawidłowy'),
	];
}

const RULES: Rule[] = [
	{ field: 'number', problem: 'missing', values: { ...NEW_INVOICE, nr: '' }, message: 'Numer faktury jest wymagany' },
	{
		field: 'issue date',
		problem: 'missing',
		values: { ...NEW_INVOICE, date: '' },
		message: 'Data wystawienia faktury jest wymagana',
	},
	{
		field: 'completion date',
		problem: 'missing',
		values: { ...NEW_INVOICE, completionDate: '' },
		message: 'Data realizacji faktury jest wymagana',
	},
	{
		field: 'gross price',
		problem: 'missing',
		values: { ...NEW_INVOICE, price: '' },
		message: 'Cena brutto faktury jest wymagana',
	},
	{
		field: 'gross price',
		problem: 'negative',
		values: { ...NEW_INVOICE, price: '-1' },
		message: 'Cena brutto faktury nie może być liczbą ujemną',
	},
	...partyRules(
		'seller',
		'Numer NIP sprzedawcy jest wymagany',
		'Numer NIP sprzedawcy jest nieprawidłowy',
		'Nazwa sprzedawcy jest wymagana',
	),
	...partyRules(
		'buyer',
		'Numer NIP kupca jest wymagany',
		'Numer NIP kupca jest nieprawidłowy',
		'Nazwa kupca jest wymagana',
	),
];

const TAX_RATES: [string, string][] = [
	['A', '23'],
	['B', '8'],
	['C', '5'],
	['D', '0'],
	['E', '0'],
];

describe('Invoice form', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('names the button that closes the invoice details', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		expect(screen.queryByRole('button', { name: 'Zamknij detale faktury' })).toBeInTheDocument();
	});

	it('names the calendar buttons of the issue and completion dates', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		expect(screen.queryByRole('button', { name: 'Wybierz datę wystawienia faktury' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Wybierz datę realizacji faktury' })).toBeInTheDocument();
	});

	it("names each good's fields and remove button with the good's number", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		expect([
			valueOf('combobox', 'Nazwa towaru 2'),
			valueOf('spinbutton', 'Ilość towaru 2'),
			chosenIn('Jednostka miary towaru 2'),
			valueOf('spinbutton', 'Cena jednostkowa towaru netto 2'),
			valueOf('spinbutton', 'Rabat towaru 2'),
			valueOf('spinbutton', 'Cena netto towaru 2'),
			chosenIn('Typ opodatkowania towaru 2'),
			valueOf('spinbutton', 'Kwota podatku Vat towaru 2'),
		]).toEqual(['Ziemniaki', '20', 'szt', '1.5', '2', '28', 'B', '2.24']);
		expect(screen.queryByRole('button', { name: 'Usuń towar 2' })).toBeInTheDocument();
	});

	it("links each good's visible labels to that good's own fields", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		expect(
			[
				...screen.getAllByLabelText('Nazwa towaru'),
				...screen.getAllByLabelText('Ilość towaru'),
				...screen.getAllByLabelText('Cena jednostkowa towaru netto'),
				...screen.getAllByLabelText('Rabat'),
				...screen.getAllByLabelText('Cena netto'),
				...screen.getAllByLabelText('Typ opodatkowania'),
				...screen.getAllByLabelText('Kwota podatku Vat'),
			].map(shown),
		).toEqual(['Mąka', 'Ziemniaki', '10', '20', '3', '1.5', '0', '2', '30', '28', 'C', 'B', '1.5', '2.24']);
	});

	it("shows the invoice's number, restaurant and gross price", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		expect([field('nr').value, field('price').value]).toEqual([INVOICE_NR, '61.5']);
		expect(screen.getByText('Lokal').nextElementSibling?.textContent?.replace(/\s+/g, ' ').trim()).toBe(
			'Kraków, ul Floriańska',
		);
	});

	it('shows the issue and completion days the backend sends, in every timezone', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		expect([field('date').value, field('completionDate').value]).toEqual(['2026-12-14', '2026-12-15']);
	});

	it("shows the seller's and the buyer's names, NIP numbers and addresses", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		const parties = (['seller', 'buyer'] as const).map((party) =>
			(['Name', 'Nip', 'City', 'Street', 'HouseNr', 'FlatNr', 'Postcode'] as const).map(
				(part) => field(`${party}${part}`).value,
			),
		);

		expect(parties).toEqual([
			['Hurtownia Smak', '1234563218', 'Wieliczka', 'Długa', '5', '2', '32-020'],
			['Restauracja Floriańska', '5260250274', 'Kraków', 'Floriańska', '10', '1', '31-019'],
		]);
	});

	it('sends the whole invoice with its days unchanged when it is saved', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);

		await save(user, backend);

		expect(savedBodies(backend)).toEqual([SAVED_INVOICE]);
	});

	it('confirms that the invoice was saved', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);

		await save(user, backend);

		expect(screen.queryByText('Dane zostały zaktualizowane', { selector: '[role=status]' })).toBeInTheDocument();
	});

	it('leaves a removed good out of the saved invoice', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);

		await user.click(screen.getByRole('button', { name: 'Usuń towar 1' }));
		await save(user, backend);

		expect(savedBodies(backend)).toEqual([{ ...SAVED_INVOICE, goods: [POTATOES] }]);
	});

	it('sends the id of the ingredient whose name is typed for a good', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);

		await replace(user, screen.getByRole('combobox', { name: 'Nazwa towaru 1' }), 'Ziemniaki');
		await save(user, backend);

		expect(savedBodies(backend)).toEqual([{ ...SAVED_INVOICE, goods: [{ ...FLOUR, ingredientId: 2 }, POTATOES] }]);
	});

	it('sends a good added to the invoice', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);

		await addGood(user, 3, NEW_FLOUR);
		await save(user, backend);

		expect(savedBodies(backend)).toEqual([{ ...SAVED_INVOICE, goods: [FLOUR, POTATOES, FLOUR] }]);
	});

	TAX_RATES.forEach(([taxType, tax]) => {
		it(`fills in a VAT of ${tax} for tax type ${taxType} on a net price of 100`, async () => {
			const user = userEvent.setup();
			const backend = await openInvoicesPage();

			await openInvoice(user, backend);
			await addGood(user, 3, { ...NEW_FLOUR, netPrice: '100', taxType: '' });
			await replace(user, screen.getByRole('spinbutton', { name: 'Kwota podatku Vat towaru 3' }), '7');

			await choose(user, 'Typ opodatkowania towaru 3', taxType);

			expect(valueOf('spinbutton', 'Kwota podatku Vat towaru 3')).toBe(tax);
		});
	});

	it("shows the backend's message under the field it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { sellerNip: 'errors.invoice.nipInvalid' });
		await openInvoice(user, backend);

		await save(user, backend);

		expect(screen.queryByText('Podany nip jest nieprawidłowy')).toBeInTheDocument();
	});

	it("shows the backend's message under the good's field it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { 'goods[1].unitId': 'errors.unit.notFound' });
		await openInvoice(user, backend);

		await save(user, backend);

		expect(screen.queryByText('Jednostka o podanym identyfikatorze nie istnieje')).toBeInTheDocument();
	});

	it('shows the form error when the backend rejects the invoice', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { sellerNip: 'errors.invoice.nipInvalid' });
		await openInvoice(user, backend);

		await save(user, backend);

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	RULES.forEach((rule) => {
		it(`shows a message and sends nothing when a new invoice's ${rule.field} is ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const backend = await openInvoicesPage();

			await openNewInvoice(user, backend);

			await fillInvoice(user, rule.values);
			await addGood(user, 1, NEW_FLOUR);
			await save(user, backend);

			expect(screen.queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', ADD_INVOICE)).toEqual([]);
		});
	});

	it('shows a message and sends nothing when a new invoice has no goods', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openNewInvoice(user, backend);

		await fillInvoice(user, NEW_INVOICE);
		await save(user, backend);

		expect(screen.queryByText('Lista towarów na fakturze nie może być pusta')).toBeInTheDocument();
		expect(backend.requests('POST', ADD_INVOICE)).toEqual([]);
	});

	it('sends a new invoice with its days, seller, buyer and goods', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('POST', ADD_INVOICE).reply(200, ACCEPTED);

		await fillNewInvoice(user, backend);
		await save(user, backend);

		expect(savedBodies(backend, 'POST', ADD_INVOICE)).toEqual([
			{ ...SAVED_INVOICE, nr: 'FV/1/2027', restaurantId: '1', goods: [FLOUR] },
		]);
	});

	it('confirms that a new invoice was saved', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('POST', ADD_INVOICE).reply(200, ACCEPTED);

		await fillNewInvoice(user, backend);
		await save(user, backend);

		expect(screen.queryByText('Faktura została dodana')).toBeInTheDocument();
	});

	it("shows the backend's message when a new invoice's number is taken", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('POST', ADD_INVOICE).reply(400, { nr: 'errors.invoice.nrTaken' });

		await fillNewInvoice(user, backend);
		await save(user, backend);

		expect(screen.queryByText('Faktura o podanym numerze już istnieje')).toBeInTheDocument();
	});

	it('loads the invoice list again after an invoice is saved', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);

		await save(user, backend);

		expect(backend.requests('POST', INVOICE_LIST).length).toBe(2);
	});

	it('loads the invoice list again after a new invoice is saved', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('POST', ADD_INVOICE).reply(200, ACCEPTED);
		await fillNewInvoice(user, backend);

		await save(user, backend);

		expect(backend.requests('POST', INVOICE_LIST).length).toBe(2);
	});

	it('goes back to the first page, where the newest invoices are, after a new invoice is saved', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(undefined, undefined, 25);

		backend.on('POST', ADD_INVOICE).reply(200, ACCEPTED);
		await user.click(pageEntry('2'));
		await backend.settled();
		await fillNewInvoice(user, backend);

		await save(user, backend);

		expect(backend.requests('POST', INVOICE_LIST).map(({ body }) => fieldOf(body, 'pageNr'))).toEqual([0, 1, 0]);
		expect(currentPage()).toBe('1');
	});

	it('empties the form and keeps the confirmation after a new invoice is saved', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('POST', ADD_INVOICE).reply(200, ACCEPTED);
		await fillNewInvoice(user, backend);

		await save(user, backend);

		expect([field('nr').value, field('sellerName').value]).toEqual(['', '']);
		expect(screen.queryByRole('combobox', { name: 'Nazwa towaru 1' })).not.toBeInTheDocument();
		expect(screen.queryByText('Faktura została dodana')).toBeInTheDocument();
		expect(screen.queryByText('Numer faktury jest wymagany')).not.toBeInTheDocument();
	});

	it('sends nothing more when the emptied form is saved again', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('POST', ADD_INVOICE).reply(200, ACCEPTED);
		await fillNewInvoice(user, backend);
		await save(user, backend);

		await save(user, backend);

		expect(backend.requests('POST', ADD_INVOICE).length).toBe(1);
	});

	it('sends a new invoice once when Zapisz is clicked twice in quick succession', async () => {
		const user = userEvent.setup({ delay: null });
		const backend = await openInvoicesPage();

		backend.on('POST', ADD_INVOICE).reply(200, ACCEPTED);
		await fillNewInvoice(user, backend);

		await user.dblClick(screen.getByRole('button', { name: 'Zapisz' }));
		await backend.settled();

		expect(backend.requests('POST', ADD_INVOICE).length).toBe(1);
	});

	it('empties the form at once when a new invoice is started after viewing one', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		await user.click(screen.getByRole('button', { name: 'Dodaj nową fakturę' }));

		expect(field('nr')).toHaveValue('');
		expect(screen.queryByRole('combobox', { name: 'Nazwa towaru 1' })).not.toBeInTheDocument();
		await backend.settled();
	});

	it("keeps a new invoice's form empty when the invoice opened just before arrives late", async () => {
		const user = userEvent.setup({ delay: null });
		const backend = await openInvoicesPage();

		await user.click(screen.getByRole('button', { name: `Edytuj fakturę ${INVOICE_NR}` }));
		await user.click(screen.getByRole('button', { name: 'Dodaj nową fakturę' }));
		await backend.settled();

		expect(field('nr')).toHaveValue('');
		expect(screen.queryByRole('combobox', { name: 'Nazwa towaru 1' })).not.toBeInTheDocument();
	});

	it('drops the confirmation when another invoice is opened', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);
		await save(user, backend);

		await openInvoice(user, backend, OTHER_NR);

		expect(field('nr')).toHaveValue(OTHER_NR);
		expect(screen.queryByText('Dane zostały zaktualizowane')).not.toBeInTheDocument();
	});

	it("shows only the general message, not the form's error summary, when the server fails", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(500, aServerError());
		await openInvoice(user, backend);

		await save(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it("drops the backend's message when another invoice is opened", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { sellerNip: 'errors.invoice.nipInvalid' });
		await openInvoice(user, backend);
		await save(user, backend);

		await openInvoice(user, backend, OTHER_NR);

		expect(field('nr')).toHaveValue(OTHER_NR);
		expect(screen.queryByText('Podany nip jest nieprawidłowy')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	const BACKEND_MESSAGES: [string, number, Record<string, string>, string][] = [
		[
			"the seller's postcode",
			400,
			{ 'sellerAddress.postcode': 'errors.address.postcodeInvalid' },
			'Kod pocztowy jest nieprawidłowy',
		],
		[
			"a good's ingredient",
			400,
			{ 'goods[0].ingredientId': 'errors.ingredient.invalid' },
			'Identyfikator składnika nie może być liczbą ujemną',
		],
		[
			'an unknown ingredient',
			404,
			{ ingredientId: 'errors.ingredient.notFound' },
			'Składnik o podanym identyfikatorze nie istnieje',
		],
		[
			'the restaurant',
			400,
			{ restaurantId: 'errors.restaurant.required' },
			'Identyfikator restauracji nie może być pusty',
		],
		[
			'an invoice that no longer exists',
			404,
			{ invoiceNr: 'errors.invoice.notFound' },
			'Faktura o podanym numerze nie istnieje',
		],
	];

	BACKEND_MESSAGES.forEach(([what, status, reply, text]) => {
		it(`shows the backend's message for ${what}`, async () => {
			const user = userEvent.setup();
			const backend = await openInvoicesPage();

			backend.on('PUT', INVOICE).reply(status, reply);
			await openInvoice(user, backend);

			await save(user, backend);

			expect(screen.queryByText(text)).toBeInTheDocument();
		});
	});

	it('offers no new invoice until an admin seeing all restaurants chooses one', async () => {
		await openInvoicesPage(aSession({ role: 'admin', restaurantId: 'null' }));

		expect(screen.getByRole('button', { name: 'Dodaj nową fakturę' })).toBeDisabled();
		expect(screen.queryByText('Wybierz restaurację z listy u góry, aby dodać fakturę.')).toBeInTheDocument();
	});

	it('saves an edited invoice under its own restaurant when an admin sees all restaurants', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(aSession({ role: 'admin', restaurantId: 'null' }));

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);

		await save(user, backend);

		expect(savedBodies(backend)).toEqual([SAVED_INVOICE]);
	});

	it('saves an edited invoice under its own restaurant, not the chosen one', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(MANAGER, anInvoiceWithTwoGoods({ restaurantId: 2 }));

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);

		await save(user, backend);

		expect(savedBodies(backend)).toEqual([{ ...SAVED_INVOICE, restaurantId: 2 }]);
	});

	it('fills in the VAT rounded to two decimal places', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		await addGood(user, 3, { ...NEW_FLOUR, netPrice: '12.34', taxType: 'A' });

		expect(valueOf('spinbutton', 'Kwota podatku Vat towaru 3')).toBe('2.84');
	});

	it('fills in the VAT again when the net price changes after the tax type is chosen', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);
		await addGood(user, 3, { ...NEW_FLOUR, netPrice: '100', taxType: 'A' });

		await replace(user, screen.getByRole('spinbutton', { name: 'Cena netto towaru 3' }), '200');

		expect(valueOf('spinbutton', 'Kwota podatku Vat towaru 3')).toBe('46');
	});

	it('sends the VAT typed over the filled-in one', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);
		await addGood(user, 3, { ...NEW_FLOUR, netPrice: '100', taxType: 'A' });

		await replace(user, screen.getByRole('spinbutton', { name: 'Kwota podatku Vat towaru 3' }), '22.99');
		await save(user, backend);

		expect(savedBodies(backend)).toEqual([
			{ ...SAVED_INVOICE, goods: [FLOUR, POTATOES, { ...FLOUR, netPrice: 100, taxType: 'A', taxPrice: 22.99 }] },
		]);
	});

	it('names the goods of an opened invoice whose VAT differs from their rate', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(
			MANAGER,
			anInvoice({ goods: [aGood(), aGood({ id: 2, ingredientId: 2, taxPrice: 9, taxDifferent: true })] }),
		);

		await openInvoice(user, backend);

		expect(screen.queryByText(differentTax('2. Ziemniaki'))).toBeInTheDocument();
	});

	it('says nothing about the VAT of an opened invoice when none differs', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		expect(screen.queryByText(/Kwota VAT inna/)).not.toBeInTheDocument();
	});

	it('names the goods the backend reports after a save, and no more once a later save reports none', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, { goodsWithDifferentTax: [0, 1] });
		await openInvoice(user, backend);
		await save(user, backend);

		expect(screen.queryByText(differentTax('1. Mąka, 2. Ziemniaki'))).toBeInTheDocument();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await save(user, backend);

		expect(screen.queryByText(/Kwota VAT inna/)).not.toBeInTheDocument();
	});

	it('names the goods of a new invoice whose VAT differs after its form is emptied', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('POST', ADD_INVOICE).reply(200, { goodsWithDifferentTax: [0] });
		await fillNewInvoice(user, backend);
		await save(user, backend);

		expect(field('nr')).toHaveValue('');
		expect(screen.queryByText(differentTax('1. Mąka'))).toBeInTheDocument();
	});

	it('drops the note about the VAT when another invoice is opened', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage(MANAGER, anInvoice({ goods: [aGood({ taxDifferent: true })] }));

		await openInvoice(user, backend);
		await openInvoice(user, backend, OTHER_NR);

		expect(field('nr')).toHaveValue(OTHER_NR);
		expect(screen.queryByText(/Kwota VAT inna/)).not.toBeInTheDocument();
	});

	it('shows a message and sends nothing when a good is renamed to an ingredient not in the list', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		await replace(user, screen.getByRole('combobox', { name: 'Nazwa towaru 1' }), 'Cukier');
		await save(user, backend);

		expect(screen.queryByText('Nie znaleziono składnika o podanej nazwie.')).toBeInTheDocument();
		expect(backend.requests('PUT', INVOICE)).toEqual([]);
	});

	it("shows a message and sends nothing when a new good's name is not in the list", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		await addGood(user, 3, { ...NEW_FLOUR, ingredient: 'Cukier' });
		await save(user, backend);

		expect(screen.queryByText('Nie znaleziono składnika o podanej nazwie.')).toBeInTheDocument();
		expect(backend.requests('PUT', INVOICE)).toEqual([]);
	});

	it('saves a renumbered invoice again under its new number', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		backend.on('PUT', '/supply/invoice/?nr=FV/12/2026/K').reply(200, ACCEPTED);
		await openInvoice(user, backend);
		await replace(user, field('nr'), 'FV/12/2026/K');
		await save(user, backend);

		await save(user, backend);

		expect(backend.requests('PUT', INVOICE).length).toBe(1);
		expect(savedBodies(backend, 'PUT', '/supply/invoice/?nr=FV/12/2026/K')).toEqual([
			{ ...SAVED_INVOICE, nr: 'FV/12/2026/K' },
		]);
	});
});

/** The field's group, with its messages: the group its label sits in. */
function groupOf(element: HTMLElement): Queries {
	const label = asInstance(element, HTMLInputElement).labels?.[0];

	return within(asInstance(label?.parentElement, HTMLElement));
}

describe('Invoice form fields', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("keeps a seller's name longer than allowed whole and shows its message instead of cutting it", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);
		await replace(user, field('sellerName'), 'x'.repeat(66));
		await save(user, backend);

		expect(field('sellerName')).toHaveValue('x'.repeat(66));
		expect(screen.queryByText('Nazwa sprzedawcy nie może przekraczać 65 znaków')).toBeInTheDocument();
	});

	it("marks the invoice's own, the seller's and the buyer's fields as required", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openNewInvoice(user, backend);

		const required = keysOf(FIELDS).map((name) => field(name).hasAttribute('required'));

		expect(required).toEqual(keysOf(FIELDS).map(() => true));
	});

	it('shows the required-number message once an emptied invoice number is left', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);
		await user.clear(field('nr'));
		await user.tab();

		expect(groupOf(field('nr')).queryByText('Numer faktury jest wymagany')).toBeInTheDocument();
	});

	it('shows no message while the emptied invoice number still has the focus', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);
		await user.clear(field('nr'));

		expect(screen.queryByText('Numer faktury jest wymagany')).not.toBeInTheDocument();
	});

	it("shows the form's error summary once an emptied field is left", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);
		await user.clear(field('nr'));
		await user.tab();

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the invoice number when an empty new invoice is saved', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openNewInvoice(user, backend);
		await save(user, backend);

		expect(field('nr')).toHaveFocus();
	});

	it("puts the focus on the buyer's postcode when it is the only field with an error", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);
		await replace(user, field('buyerPostcode'), '31019');
		await save(user, backend);

		expect(field('buyerPostcode')).toHaveFocus();
	});

	it('disables Zapisz while the invoice is being saved', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();
		const answer = backend.on('PUT', INVOICE).replyLater(200, ACCEPTED);

		await openInvoice(user, backend);
		await save(user, backend);

		expect(screen.getByRole('button', { name: 'Zapisz' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it("shows the backend's message about the seller's NIP under the seller's NIP", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { sellerNip: 'errors.invoice.nipInvalid' });
		await openInvoice(user, backend);
		await save(user, backend);

		expect(groupOf(field('sellerNip')).queryByText('Podany nip jest nieprawidłowy')).toBeInTheDocument();
	});

	it("shows the backend's message about the buyer's postcode under the buyer's postcode", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { 'buyerAddress.postcode': 'test.buyerPostcodeInvalid' });
		await openInvoice(user, backend);
		await save(user, backend);

		expect(
			groupOf(field('buyerPostcode')).queryByText('Kod pocztowy kupca jest nieprawidłowy'),
		).toBeInTheDocument();
	});

	it("shows the backend's message about a good's net price under that good's net price", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { 'goods[1].netPrice': 'test.netPriceTooHigh' });
		await openInvoice(user, backend);
		await save(user, backend);

		const netPrice = screen.getByRole('spinbutton', { name: 'Cena netto towaru 2' });

		expect(groupOf(netPrice).queryByText('Cena netto jest za wysoka')).toBeInTheDocument();
	});

	it("shows the backend's message about a field the form does not have under Zapisz", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { supplierId: 'test.noSupplier' });
		await openInvoice(user, backend);
		await save(user, backend);

		expect(screen.queryByText('Dostawca nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the error summary once the rejected field is changed", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { sellerNip: 'errors.invoice.nipInvalid' });
		await openInvoice(user, backend);
		await save(user, backend);

		await replace(user, field('sellerNip'), '5260250274');

		expect(screen.queryByText('Podany nip jest nieprawidłowy')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('saves again only once the rejected field is changed, putting the focus there until then', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(400, { sellerNip: 'errors.invoice.nipInvalid' });
		await openInvoice(user, backend);
		await save(user, backend);

		await save(user, backend);

		expect(backend.requests('PUT', INVOICE)).toHaveLength(1);
		expect(field('sellerNip')).toHaveFocus();
	});

	it("keeps a good's typed VAT when another good is removed", async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		backend.on('PUT', INVOICE).reply(200, ACCEPTED);
		await openInvoice(user, backend);
		await replace(user, screen.getByRole('spinbutton', { name: 'Kwota podatku Vat towaru 2' }), '2.5');
		await user.click(screen.getByRole('button', { name: 'Usuń towar 1' }));
		await save(user, backend);

		expect(savedBodies(backend)).toEqual([{ ...SAVED_INVOICE, goods: [{ ...POTATOES, taxPrice: 2.5 }] }]);
	});

	it('names the units in English once the language is switched, and keeps what is typed', async () => {
		const user = userEvent.setup();
		const backend = await openInvoicesPage();

		await openInvoice(user, backend);

		const number = field('nr');

		await replace(user, number, 'FV/99');
		backend.on('GET', '/supply/unit/').reply(200, [
			{ id: 1, name: 'kg' },
			{ id: 2, name: 'pcs' },
		]);

		await switchToEnglish(user, backend);

		expect(number).toHaveValue('FV/99');
		expect(screen.queryAllByRole('option', { name: 'pcs', selected: true }).length).toBe(1);
	});
});
