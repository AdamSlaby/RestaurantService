import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aMealInfo, aMealShortInfo, aMenuView, anIngredientView } from '../../../testing/builders/meal';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { aType } from '../../../testing/builders/type';
import { answerDashboard } from '../../../testing/dashboard';
import { FakeBackend } from '../../../testing/fake-backend';
import { currentPage, pageEntry } from '../../../testing/pagination';
import { Queries } from '../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { switchToEnglish } from '../../../testing/switch-language';
import { asInstance, fieldOf } from '../../../testing/typed';

type User = ReturnType<typeof userEvent.setup>;

const MEAL_LIST = '/menu/meal/list';
const ZUREK = aMealShortInfo({ id: 1, type: 'Zupy', name: 'Żurek', price: 18.5 });
const PIEROGI = aMealShortInfo({ id: 2, type: 'Dania główne', name: 'Pierogi ruskie', price: 24 });

const FIRST_REQUEST = { typeId: null, sortEvent: null, pageNr: 0 };
const PRICE_SORT = { column: 'price', direction: 0 };

const WINTER_WITH_PIEROGI = aMenuView({
	id: 1,
	season: 'WINTER',
	mealMap: { 1: [{ id: 1, name: 'Żurek' }], 2: [{ id: 2, name: 'Pierogi ruskie' }] },
});

const MENUS = [
	aMenuView({ id: 1, season: 'WINTER', mealMap: { 1: [{ id: 1, name: 'Żurek' }] } }),
	aMenuView({ id: 2, season: 'SPRING' }),
	aMenuView({ id: 3, season: 'SUMMER' }),
	aMenuView({ id: 4, season: 'AUTUMN' }),
];

const MAIN_COURSES = aType({ id: 2, names: { PL: 'Dania główne', EN: 'Main courses' } });

/** The Polish names in the types dialog, from its first row to its last. */
function typeNames(): string[] {
	return dialog()
		.getAllByPlaceholderText('Wpisz nazwę typu (polski)')
		.map((field: HTMLElement) => asInstance(field, HTMLInputElement).value);
}

async function openMenuPage(totalElements = 2): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/menu', {
		session: aSession({ role: 'admin', restaurantId: 'null' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('GET', '/menu/ingredient/').reply(200, [
				{ id: 1, name: 'Mąka' },
				{ id: 2, name: 'Ziemniaki' },
			]);
			replies.on('POST', MEAL_LIST).reply(200, { totalElements, meals: [ZUREK, PIEROGI] });
			replies.on('GET', '/menu/all').reply(200, MENUS);
			replies.on('GET', '/menu/type/').reply(200, [aType(), MAIN_COURSES]);
			replies.on('GET', '/menu/unit/').reply(200, [
				{ id: 1, name: 'g' },
				{ id: 2, name: 'ml' },
			]);
		},
	});

	return backend;
}

async function openMealDialog(user: User): Promise<FakeBackend> {
	const backend = await openMenuPage();

	backend.on('GET', '/menu/meal/info/1').reply(
		200,
		aMealInfo({
			ingredients: [
				anIngredientView({ id: 1, name: 'Mąka' }),
				anIngredientView({ id: 2, name: 'Ziemniaki', amount: 200 }),
			],
		}),
	);
	await user.click(screen.getByRole('button', { name: 'Edytuj: Żurek' }));
	await backend.settled();

	return backend;
}

/** The part of the page under a season menu's heading. */
function seasonMenu(heading: string): Queries {
	return within(asInstance(screen.getByRole('heading', { name: heading }).parentElement, HTMLElement));
}

function bodies(backend: FakeBackend): unknown[] {
	return backend.requests('POST', MEAL_LIST).map((request) => request.body);
}

function lastBody(backend: FakeBackend): unknown {
	const all = bodies(backend);

	return all[all.length - 1];
}

async function goToPage(user: User, backend: FakeBackend, page: string): Promise<void> {
	await user.click(pageEntry(page));
	await backend.settled();
}

async function sortByPrice(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('columnheader', { name: 'Cena' }));
	await backend.settled();
}

async function confirmRemoval(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Usuń: Żurek' }));
	await user.click(screen.getByRole('button', { name: 'Tak' }));
	await backend.settled();
}

const ADD_MEAL = '/menu/meal/';
const UPDATE_MEAL = '/menu/meal/1';
const PICTURE = new File(['jpg'], 'barszcz.jpg', { type: 'image/jpeg' });

function dialog(): Queries {
	return within(screen.getByRole('dialog'));
}

async function openNewMealDialog(user: User): Promise<FakeBackend> {
	const backend = await openMenuPage();

	await user.click(screen.getByRole('button', { name: 'Dodaj nowy posiłek' }));

	return backend;
}

interface MealValues {
	type: string;
	name: string;
	price: string;
}

/** Fills the meal's own fields; an empty value leaves the field as it is. */
async function fillMeal(user: User, values: MealValues): Promise<void> {
	if (values.type !== '') {
		const types = dialog().getByRole('combobox', { name: 'Typ posiłku' });

		await user.selectOptions(types, within(types).getByRole('option', { name: values.type }));
	}

	if (values.name !== '') {
		await user.type(dialog().getByLabelText('Nazwa posiłku'), values.name);
	}

	if (values.price !== '') {
		await user.type(dialog().getByLabelText('Cena posiłku'), values.price);
	}
}

/** Adds an ingredient row and fills it; the unit stays the first one, g. */
async function addIngredient(user: User, name: string, amount: string): Promise<void> {
	await user.click(dialog().getByRole('button', { name: 'Dodaj składnik' }));

	const nameField = asInstance(dialog().getAllByPlaceholderText('Wpisz nazwę składnika').pop(), HTMLInputElement);
	const amountField = asInstance(dialog().getAllByPlaceholderText('Wpisz ilość składnika').pop(), HTMLInputElement);

	await user.type(nameField, name);
	await user.clear(amountField);
	await user.type(amountField, amount);
}

async function saveMeal(user: User, backend: FakeBackend): Promise<void> {
	await user.click(dialog().getByRole('button', { name: 'Zapisz' }));
	await backend.settled();
}

function valuesOf(placeholder: string): string[] {
	return dialog()
		.getAllByPlaceholderText(placeholder)
		.map((field: HTMLElement) => asInstance(field, HTMLInputElement).value);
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

const NEW_MEAL: MealValues = { type: 'Zupy', name: 'Barszcz', price: '15' };

interface MealRule {
	problem: string;
	values: MealValues;
	message: string;
}

const MEAL_RULES: MealRule[] = [
	{ problem: 'the type is missing', values: { ...NEW_MEAL, type: '' }, message: 'Typ posiłku jest wymagany' },
	{ problem: 'the name is missing', values: { ...NEW_MEAL, name: '' }, message: 'Nazwa posiłku jest wymagana' },
	{
		problem: 'the name is longer than 30 characters',
		values: { ...NEW_MEAL, name: 'x'.repeat(31) },
		message: 'Nazwa posiłku jest za długa. Może mieć maksymalnie 30 znaków.',
	},
	{ problem: 'the price is missing', values: { ...NEW_MEAL, price: '' }, message: 'Cena posiłku jest wymagana' },
	{
		problem: 'the price is negative',
		values: { ...NEW_MEAL, price: '-1' },
		message: 'Cena posiłku musi być liczbą dodatnią',
	},
];

const TYPES = '/menu/type/';
const BEVERAGES = aType({ id: 3, names: { PL: 'Napoje', EN: 'Beverages' } });
const MENU = '/menu/';
const TAKEN = 'Posiłek już został dodany do danego menu.';

async function openTypesDialog(user: User): Promise<FakeBackend> {
	const backend = await openMenuPage();

	await user.click(screen.getByRole('button', { name: 'Dodaj nowy typ dań' }));

	return backend;
}

/** The open panel of a type in a season menu. */
function panel(heading: string, type: string): Queries {
	return within(seasonMenu(heading).getByRole('region', { name: type }));
}

async function addToMenu(user: User, backend: FakeBackend, heading: string, type: string, meal: string): Promise<void> {
	await openPanel(user, heading, type);
	await user.type(panel(heading, type).getByPlaceholderText('Nazwa lub id potrawy'), meal);
	await user.click(panel(heading, type).getByRole('button', { name: `Dodaj do menu: ${type}` }));
	await backend.settled();
}

/** Opens a type's panel in a season menu unless it is open already. */
async function openPanel(user: User, heading: string, type: string): Promise<void> {
	const header = seasonMenu(heading).getByRole('button', { name: type });

	if (header.getAttribute('aria-expanded') !== 'true') {
		await user.click(header);
	}
}

describe('Menu management page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("names each meal's actions after the meal", async () => {
		await openMenuPage();

		const actions = ['Zobacz pełne informacje: Żurek', 'Edytuj: Żurek', 'Usuń: Żurek'].filter(
			(name) => screen.queryByRole('button', { name }) !== null,
		);

		expect(actions).toEqual(['Zobacz pełne informacje: Żurek', 'Edytuj: Żurek', 'Usuń: Żurek']);
	});

	it('names the type filter in Polish', async () => {
		await openMenuPage();

		expect(screen.queryByRole('combobox', { name: 'Typ' })).toBeInTheDocument();
	});

	it("names a season menu's remove and add buttons after the meal and the type", async () => {
		const user = userEvent.setup();

		await openMenuPage();

		await openPanel(user, 'Menu zimowe', 'Zupy');

		const winter = seasonMenu('Menu zimowe');

		expect(winter.queryByRole('button', { name: 'Usuń z menu: Żurek' })).toBeInTheDocument();
		expect(winter.queryByRole('button', { name: 'Dodaj do menu: Zupy' })).toBeInTheDocument();
	});

	it("names the meal types dialog's buttons", async () => {
		const user = userEvent.setup();

		await openMenuPage();

		await user.click(screen.getByRole('button', { name: 'Dodaj nowy typ dań' }));

		const dialog = within(screen.getByRole('dialog'));

		expect(dialog.queryByRole('button', { name: 'Zmień nazwę typu: Zupy' })).toBeInTheDocument();
		expect(dialog.queryByRole('button', { name: 'Dodaj typ' })).toBeInTheDocument();
	});

	it("names the meal dialog's type list by its label and describes the meal's picture", async () => {
		const user = userEvent.setup();

		await openMealDialog(user);

		const dialog = within(screen.getByRole('dialog'));

		expect(dialog.queryByRole('combobox', { name: 'Typ posiłku' })).toBeInTheDocument();
		expect(dialog.queryByRole('img', { name: 'Aktualne zdjęcie posiłku' })).toBeInTheDocument();
	});

	it("names each ingredient's unit list and numbers its remove button", async () => {
		const user = userEvent.setup();

		await openMealDialog(user);

		const dialog = within(screen.getByRole('dialog'));

		expect(dialog.getAllByRole('combobox', { name: 'Jednostka' }).length).toBe(2);
		expect(dialog.queryByRole('button', { name: 'Usuń składnik 1' })).toBeInTheDocument();
		expect(dialog.queryByRole('button', { name: 'Usuń składnik 2' })).toBeInTheDocument();
	});

	it("numbers a new ingredient's remove button after the meal's ingredients", async () => {
		const user = userEvent.setup();

		await openMealDialog(user);

		await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Dodaj składnik' }));

		expect(
			within(screen.getByRole('dialog')).queryByRole('button', { name: 'Usuń składnik 3' }),
		).toBeInTheDocument();
	});

	it('describes the preview of a chosen picture', async () => {
		const user = userEvent.setup();

		await openMealDialog(user);

		await user.upload(
			within(screen.getByRole('dialog')).getByLabelText('Zdjęcie posiłku'),
			new File(['jpg'], 'zurek.jpg', { type: 'image/jpeg' }),
		);

		expect(await screen.findByRole('img', { name: 'Podgląd wybranego zdjęcia' })).toBeInTheDocument();
	});

	it('lists the meals the backend sends with their types and prices', async () => {
		await openMenuPage();

		const rows = ['Żurek', 'Pierogi ruskie'].map((name) => {
			const row = within(screen.getByRole('row', { name: new RegExp(name) }));

			return [row.getByRole('rowheader'), ...row.getAllByRole('cell').slice(0, 3)].map((cell) =>
				cell.textContent?.replace(/\s+/g, ' ').trim(),
			);
		});

		expect(rows).toEqual([
			['1', 'Zupy', 'Żurek', '18,50 zł'],
			['2', 'Dania główne', 'Pierogi ruskie', '24,00 zł'],
		]);
	});

	it('asks for the first page of all meals, unsorted, when it opens', async () => {
		const backend = await openMenuPage();

		expect(bodies(backend)).toEqual([FIRST_REQUEST]);
	});

	it('searches by meal name and type', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		await user.type(screen.getByPlaceholderText('Nazwa dania bądź napoju'), 'Żur');

		const typeFilter = screen.getByRole('combobox', { name: 'Typ' });

		await user.selectOptions(typeFilter, within(typeFilter).getByRole('option', { name: 'Zupy' }));
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({ mealName: 'Żur', typeId: 1, sortEvent: null, pageNr: 0 });
	});

	it('loads the page chosen in the pagination', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage(25);

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({ ...FIRST_REQUEST, pageNr: 1 });
		expect(currentPage()).toBe('2');
	});

	it('sorts by price ascending, then descending, then not at all', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		await sortByPrice(user, backend);
		await sortByPrice(user, backend);
		await sortByPrice(user, backend);

		expect(bodies(backend).map((body) => fieldOf(body, 'sortEvent'))).toEqual([
			null,
			PRICE_SORT,
			{ column: 'price', direction: 1 },
			{ column: 'price', direction: 2 },
		]);
	});

	it('sorts by type', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		await user.click(screen.getByRole('columnheader', { name: 'Typ' }));
		await backend.settled();

		expect(fieldOf(lastBody(backend), 'sortEvent')).toEqual({ column: 'type', direction: 0 });
	});

	it('keeps the sort when another page is loaded', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage(25);

		await sortByPrice(user, backend);

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({ ...FIRST_REQUEST, sortEvent: PRICE_SORT, pageNr: 1 });
	});

	it('keeps the sort when searching', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		await sortByPrice(user, backend);

		await user.type(screen.getByPlaceholderText('Nazwa dania bądź napoju'), 'Żur');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({ mealName: 'Żur', typeId: null, sortEvent: PRICE_SORT, pageNr: 0 });
	});

	it('goes back to the first page of the pagination after a search', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage(25);

		await goToPage(user, backend, '2');

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual(FIRST_REQUEST);
		expect(currentPage()).toBe('1');
	});

	it("stays on the search's first page when the answer for an earlier page arrives after it", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage(25);

		const pageTwo = backend.on('POST', MEAL_LIST).replyLater(200, { totalElements: 25, meals: [] });

		await goToPage(user, backend, '2');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();
		pageTwo.release();
		await backend.settled();

		expect(currentPage()).toBe('1');
	});

	it("shows the search's results, not an earlier page's answer that arrives after them", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage(25);
		const pageTwo = backend.on('POST', MEAL_LIST).replyLater(200, {
			totalElements: 25,
			meals: [aMealShortInfo({ id: 9, name: 'Stary bigos' })],
		});

		await goToPage(user, backend, '2');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();
		pageTwo.release();
		await backend.settled();

		expect(screen.queryByRole('row', { name: /Żurek/ })).toBeInTheDocument();
		expect(screen.queryByRole('row', { name: /Stary bigos/ })).not.toBeInTheDocument();
	});

	it('goes back to the first page on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage(25);

		await user.type(screen.getByPlaceholderText('Nazwa dania bądź napoju'), 'Żur');
		await goToPage(user, backend, '2');

		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({ mealName: null, typeId: null, sortEvent: null, pageNr: 0 });
		expect(currentPage()).toBe('1');
	});

	it('stops sorting and clears the sort arrow on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		await sortByPrice(user, backend);

		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(fieldOf(lastBody(backend), 'sortEvent')).toBeNull();
		expect(screen.getByRole('columnheader', { name: 'Cena' }).getAttribute('aria-sort')).toBe('none');
	});

	it('opens the meal dialog from a row', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('GET', '/menu/meal/info/1').reply(200, aMealInfo());

		await user.click(screen.getByRole('button', { name: 'Zobacz pełne informacje: Żurek' }));
		await backend.settled();

		expect(
			within(screen.getByRole('dialog')).queryByRole('heading', { name: 'Dodaj/Edytuj posiłek' }),
		).toBeInTheDocument();
	});

	it('asks for confirmation before removing a meal', async () => {
		const user = userEvent.setup();

		await openMenuPage();

		await user.click(screen.getByRole('button', { name: 'Usuń: Żurek' }));

		expect(
			within(screen.getByRole('dialog')).queryByRole('heading', {
				name: 'Czy usunąć posiłek o identyfikatorze 1?',
			}),
		).toBeInTheDocument();
	});

	it('removes the meal after confirmation and loads the list again', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/meal/1').reply(200, null);
		backend.on('POST', MEAL_LIST).reply(200, { totalElements: 1, meals: [PIEROGI] });

		await confirmRemoval(user, backend);

		expect(backend.requests('DELETE', '/menu/meal/1').length).toBe(1);
		expect(bodies(backend).length).toBe(2);
		expect(screen.queryByRole('row', { name: /Żurek/ })).not.toBeInTheDocument();
		expect(screen.queryByRole('row', { name: /Pierogi ruskie/ })).toBeInTheDocument();
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('goes to the page before when the only meal on the last page is removed', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage(11);

		await goToPage(user, backend, '2');
		backend.on('DELETE', '/menu/meal/1').reply(200, null);
		backend.on('POST', MEAL_LIST).reply(200, { totalElements: 10, meals: [] });

		await confirmRemoval(user, backend);

		expect(bodies(backend).map((body) => fieldOf(body, 'pageNr'))).toEqual([0, 1, 1, 0]);
		expect(currentPage()).toBe('1');
	});

	it('keeps the meal when the removal is cancelled', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		await user.click(screen.getByRole('button', { name: 'Usuń: Żurek' }));
		await user.click(screen.getByRole('button', { name: 'Anuluj' }));
		await backend.settled();

		expect(backend.requests('DELETE', '/menu/meal/1')).toEqual([]);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('shows why the backend refused the removal', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/meal/1').reply(404, { meal: 'errors.dish.notFound' });

		await confirmRemoval(user, backend);

		expect(dialog().queryByText('Posiłek o podanym identyfikatorze nie istnieje')).toBeInTheDocument();
	});

	it('shows a general message when the removal fails without a reason', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/meal/1').reply(500, null);

		await confirmRemoval(user, backend);

		expect(dialog().queryByText('Nie udało się usunąć posiłku.')).toBeInTheDocument();
	});

	it('disables Tak while a meal is being removed', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();
		const answer = backend.on('DELETE', '/menu/meal/1').replyLater(200, null);

		await user.click(screen.getByRole('button', { name: 'Usuń: Żurek' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it('enables Tak again after a failed removal', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/meal/1').reply(500, null);

		await user.click(screen.getByRole('button', { name: 'Usuń: Żurek' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeEnabled();
	});

	it("shows its own message in the dialog, not the server's or the general one, when the server fails the removal", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/meal/1').reply(500, aServerError());

		await confirmRemoval(user, backend);

		expect(dialog().getByRole('alert')).toHaveTextContent('Nie udało się usunąć posiłku.');
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it('opens the removal dialog without the message of an earlier refusal', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/meal/1').reply(500, null);
		await confirmRemoval(user, backend);
		await user.click(dialog().getByRole('button', { name: 'Anuluj' }));

		await user.click(screen.getByRole('button', { name: 'Usuń: Żurek' }));

		expect(dialog().queryByText('Nie udało się usunąć posiłku.')).not.toBeInTheDocument();
	});

	it("fills the meal dialog with the meal's type, name and price", async () => {
		const user = userEvent.setup();

		await openMealDialog(user);

		const types = dialog().getByRole('combobox', { name: 'Typ posiłku' });

		expect([
			within(types).getByRole('option', { selected: true }).textContent?.trim(),
			asInstance(dialog().getByLabelText('Nazwa posiłku'), HTMLInputElement).value,
			asInstance(dialog().getByLabelText('Cena posiłku'), HTMLInputElement).value,
		]).toEqual(['Zupy', 'Żurek', '18.5']);
	});

	it("lists the meal's ingredients with their amounts and units", async () => {
		const user = userEvent.setup();

		await openMealDialog(user);

		const units = dialog()
			.getAllByRole('combobox', { name: 'Jednostka' })
			.map((list: HTMLElement) => within(list).getByRole('option', { selected: true }).textContent?.trim());

		expect([valuesOf('Wpisz nazwę składnika'), valuesOf('Wpisz ilość składnika'), units]).toEqual([
			['Mąka', 'Ziemniaki'],
			['50', '200'],
			['g', 'g'],
		]);
	});

	MEAL_RULES.forEach((rule) => {
		it(`shows a message and sends nothing when ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const backend = await openNewMealDialog(user);

			await fillMeal(user, rule.values);
			await saveMeal(user, backend);

			expect(dialog().queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', ADD_MEAL)).toEqual([]);
		});
	});

	it('keeps a meal name longer than allowed whole instead of cutting it', async () => {
		const user = userEvent.setup();

		await openNewMealDialog(user);

		await user.type(dialog().getByLabelText('Nazwa posiłku'), 'x'.repeat(31));

		expect(dialog().getByLabelText('Nazwa posiłku')).toHaveValue('x'.repeat(31));
	});

	it('sends a new meal with its picture and ingredients, known ingredients by their id', async () => {
		const user = userEvent.setup();
		const backend = await openNewMealDialog(user);

		backend.on('POST', ADD_MEAL).reply(200, null);

		await fillMeal(user, NEW_MEAL);
		await user.upload(dialog().getByLabelText('Zdjęcie posiłku'), PICTURE);
		await addIngredient(user, 'Mąka', '20');
		await addIngredient(user, 'Buraki', '300');
		await saveMeal(user, backend);

		expect(sent(backend, 'POST', ADD_MEAL)).toEqual([
			{
				name: 'Barszcz',
				typeId: '1',
				price: '15',
				image: 'file barszcz.jpg',
				ingredients: JSON.stringify([
					{ id: 1, name: 'Mąka', amount: 20, unitId: 1 },
					{ id: -1, name: 'Buraki', amount: 300, unitId: 1 },
				]),
			},
		]);
	});

	it('closes the meal dialog once a new meal is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewMealDialog(user);

		backend.on('POST', ADD_MEAL).reply(200, null);

		await fillMeal(user, NEW_MEAL);
		await saveMeal(user, backend);

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Dodaj nowy posiłek' })).toBeInTheDocument();
	});

	it('confirms a new meal in a toast', async () => {
		const user = userEvent.setup();
		const backend = await openNewMealDialog(user);

		backend.on('POST', ADD_MEAL).reply(200, null);

		await fillMeal(user, NEW_MEAL);
		await saveMeal(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Posiłek został dodany');
	});

	it('confirms a changed meal in a toast', async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(200, null);

		await saveMeal(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Posiłek został zaktualizowany');
	});

	it('sends the changed meal with the ingredients it keeps', async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(200, null);

		await user.clear(dialog().getByLabelText('Cena posiłku'));
		await user.type(dialog().getByLabelText('Cena posiłku'), '19.9');
		await user.click(dialog().getByRole('button', { name: 'Usuń składnik 1' }));
		await saveMeal(user, backend);

		expect(sent(backend, 'PATCH', UPDATE_MEAL)).toEqual([
			{
				name: 'Żurek',
				typeId: '1',
				price: '19.9',
				ingredients: JSON.stringify([{ id: 2, name: 'Ziemniaki', amount: 200, unitId: 1 }]),
			},
		]);
	});

	it("shows the backend's message under the meal name when the backend rejects it", async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(400, { name: 'errors.dish.nameTaken' });

		await saveMeal(user, backend);

		expect(dialog().queryByText('Posiłek o podanej nazwie już istnieje')).toBeInTheDocument();
	});

	it('shows the form error and keeps the dialog open when the backend rejects the meal', async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(404, { typeId: 'errors.dishType.notFound' });

		await saveMeal(user, backend);

		expect(dialog().queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('shows its own message in the dialog, not the general one or the form summary, when the server fails to save a meal', async () => {
		const user = userEvent.setup();
		const backend = await openNewMealDialog(user);

		backend.on('POST', ADD_MEAL).reply(500, aServerError());

		await fillMeal(user, NEW_MEAL);
		await saveMeal(user, backend);

		expect(dialog().getByRole('alert')).toHaveTextContent('Nie udało się zapisać posiłku.');
		expect(dialog().queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it('closes the meal dialog with its close button and sends nothing', async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		await user.click(dialog().getByRole('button', { name: 'Zamknij' }));

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(backend.requests('PATCH', UPDATE_MEAL)).toEqual([]);
	});

	it("starts a new ingredient's amount empty", async () => {
		const user = userEvent.setup();

		await openNewMealDialog(user);

		await user.click(dialog().getByRole('button', { name: 'Dodaj składnik' }));

		expect(valuesOf('Wpisz ilość składnika')).toEqual(['']);
	});

	it("shows the backend's message under the ingredient it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(400, { 'ingredients[0].name': 'test.ingredientTaken' });

		await saveMeal(user, backend);

		expect(dialog().queryByText('Składnik o podanej nazwie już istnieje')).toBeInTheDocument();
	});

	it("shows the backend's message under the unit it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(404, { 'ingredients[1].unitId': 'errors.unit.notFound' });

		await saveMeal(user, backend);

		expect(dialog().queryByText('Jednostka o podanym identyfikatorze nie istnieje')).toBeInTheDocument();
	});

	it('loads the meal list again after a new meal is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewMealDialog(user);

		backend.on('POST', ADD_MEAL).reply(200, null);

		await fillMeal(user, NEW_MEAL);
		await saveMeal(user, backend);

		expect(bodies(backend).length).toBe(2);
	});

	it('goes back to the first page, where the newest meals are, after a new meal is saved', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage(25);

		backend.on('POST', ADD_MEAL).reply(200, null);
		await goToPage(user, backend, '2');

		await user.click(screen.getByRole('button', { name: 'Dodaj nowy posiłek' }));
		await fillMeal(user, NEW_MEAL);
		await saveMeal(user, backend);

		expect(bodies(backend).map((body) => fieldOf(body, 'pageNr'))).toEqual([0, 1, 0]);
		expect(currentPage()).toBe('1');
	});

	it('loads the meal list again after a meal is changed', async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(200, null);

		await saveMeal(user, backend);

		expect(bodies(backend).length).toBe(2);
	});

	it('sends no picture with a new meal saved without one after another meal was saved with one', async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(200, null);
		backend.on('POST', ADD_MEAL).reply(200, null);
		await user.upload(
			dialog().getByLabelText('Zdjęcie posiłku'),
			new File(['jpg'], 'zurek.jpg', { type: 'image/jpeg' }),
		);
		await saveMeal(user, backend);

		await user.click(screen.getByRole('button', { name: 'Dodaj nowy posiłek' }));
		await fillMeal(user, NEW_MEAL);
		await saveMeal(user, backend);

		expect(sent(backend, 'POST', ADD_MEAL)).toEqual([
			{ name: 'Barszcz', typeId: '1', price: '15', ingredients: '[]' },
		]);
	});

	it('sends a new meal once when Zapisz is clicked twice in quick succession', async () => {
		const user = userEvent.setup({ delay: null });
		const backend = await openNewMealDialog(user);

		backend.on('POST', ADD_MEAL).reply(200, null);
		await fillMeal(user, NEW_MEAL);

		await user.dblClick(dialog().getByRole('button', { name: 'Zapisz' }));
		await backend.settled();

		expect(backend.requests('POST', ADD_MEAL).length).toBe(1);
	});

	it('lists the meal types as names to edit', async () => {
		const user = userEvent.setup();

		await openTypesDialog(user);

		expect(typeNames()).toEqual(['Zupy', 'Dania główne']);
	});

	it('names the language of each type name in the language of the page', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		await switchToEnglish(user, backend);
		await user.click(screen.getByRole('button', { name: 'Add a new dish type' }));

		expect(dialog().getByPlaceholderText("Enter the new type's name (Polish)")).toBeInTheDocument();
		expect(dialog().getByPlaceholderText("Enter the new type's name (English)")).toBeInTheDocument();
	});

	it('sends a renamed meal type to the backend', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/1').reply(200, aType({ names: { PL: 'Zupy i kremy' } }));

		await user.type(dialog().getAllByPlaceholderText('Wpisz nazwę typu (polski)')[0], ' i kremy');
		await user.click(dialog().getByRole('button', { name: 'Zmień nazwę typu: Zupy i kremy' }));
		await backend.settled();

		expect(backend.requests('PUT', '/menu/type/1').map((request) => request.body)).toEqual([
			{ names: { PL: 'Zupy i kremy', EN: 'Soups' } },
		]);
	});

	it('keeps the type filter as it was while a type name is only typed, not saved', async () => {
		const user = userEvent.setup();

		await openTypesDialog(user);

		await user.type(dialog().getAllByPlaceholderText('Wpisz nazwę typu (polski)')[0], ' i kremy');

		const filter = within(screen.getByRole('combobox', { name: 'Typ', hidden: true }));

		expect(filter.queryByRole('option', { name: 'Zupy i kremy', hidden: true })).not.toBeInTheDocument();
	});

	it('shows a renamed type in the type filter once the backend accepts the name', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/1').reply(200, aType({ names: { PL: 'Zupy i kremy' } }));

		await user.type(dialog().getAllByPlaceholderText('Wpisz nazwę typu (polski)')[0], ' i kremy');
		await user.click(dialog().getByRole('button', { name: 'Zmień nazwę typu: Zupy i kremy' }));
		await backend.settled();

		const filter = within(screen.getByRole('combobox', { name: 'Typ', hidden: true }));

		expect(filter.queryByRole('option', { name: 'Zupy i kremy', hidden: true })).toBeInTheDocument();
	});

	it("shows the backend's message under a type it refuses to rename", async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/1').reply(400, { 'names[PL]': 'errors.dishType.nameTaken' });

		await user.click(dialog().getByRole('button', { name: 'Zmień nazwę typu: Zupy' }));
		await backend.settled();

		expect(dialog().queryByText('Typ posiłku o podanej nazwie już istnieje')).toBeInTheDocument();
	});

	it('shows its own message under the type, not the general one, when the server fails to rename it', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/1').reply(500, aServerError());

		await user.click(dialog().getByRole('button', { name: 'Zmień nazwę typu: Zupy' }));
		await backend.settled();

		expect(dialog().getByRole('alert')).toHaveTextContent('Nie udało się zapisać typu.');
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it('sends a meal type renamed in English with its Polish name unchanged', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/1').reply(200, aType({ names: { EN: 'Soups and creams' } }));

		await user.type(dialog().getAllByPlaceholderText('Wpisz nazwę typu (angielski)')[0], ' and creams');
		await user.click(dialog().getByRole('button', { name: 'Zmień nazwę typu: Zupy' }));
		await backend.settled();

		expect(backend.requests('PUT', '/menu/type/1').map((request) => request.body)).toEqual([
			{ names: { PL: 'Zupy', EN: 'Soups and creams' } },
		]);
	});

	it('marks only the refused name, and only in its own row', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/1').reply(400, { 'names[EN]': 'errors.dishType.nameTaken' });

		await user.click(dialog().getByRole('button', { name: 'Zmień nazwę typu: Zupy' }));
		await backend.settled();

		const marked = (placeholder: string): boolean[] =>
			dialog()
				.getAllByPlaceholderText(placeholder)
				.map((field: HTMLElement) => field.classList.contains('is-invalid'));

		expect(marked('Wpisz nazwę typu (polski)')).toEqual([false, false]);
		expect(marked('Wpisz nazwę typu (angielski)')).toEqual([true, false]);
	});

	it('shows a reason both names are refused for once', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend
			.on('POST', TYPES)
			.reply(400, { 'names[PL]': 'errors.dishType.nameRequired', 'names[EN]': 'errors.dishType.nameRequired' });

		await user.click(dialog().getByRole('button', { name: 'Dodaj typ' }));
		await backend.settled();

		expect(dialog().getAllByText('Nazwa typu posiłku jest wymagana w każdym języku').length).toBe(1);
	});

	it("sends a type's new picture and shows it", async () => {
		const user = userEvent.setup({ pointerEventsCheck: 0 });
		const backend = await openTypesDialog(user);
		const image = new File(['jpg'], 'zupy.jpg', { type: 'image/jpeg' });

		backend.on('PUT', '/menu/type/1/image').reply(200, aType({ imageUrl: 'data:image/jpeg;base64,bmV3' }));

		await user.upload(dialog().getByLabelText('Zmień zdjęcie typu: Zupy'), image);
		await backend.settled();

		const [request] = backend.requests('PUT', '/menu/type/1/image');

		expect(asInstance(asInstance(request.body, FormData).get('image'), File).name).toBe('zupy.jpg');
		expect(
			dialog()
				.getAllByRole('presentation')
				.map((picture: HTMLElement) => picture.getAttribute('src')),
		).toContain('data:image/jpeg;base64,bmV3');
	});

	it("shows the backend's message when it refuses a type's picture", async () => {
		const user = userEvent.setup({ pointerEventsCheck: 0 });
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/1/image').reply(400, { image: 'errors.image.tooLarge' });

		await user.upload(
			dialog().getByLabelText('Zmień zdjęcie typu: Zupy'),
			new File(['jpg'], 'zupy.jpg', { type: 'image/jpeg' }),
		);
		await backend.settled();

		expect(dialog().getByRole('alert')).toHaveTextContent('Rozmiar obrazka jest zbyt duży');
	});

	it('moves a type up and lists the types in the order the backend answers', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/order').reply(200, [MAIN_COURSES, aType()]);

		await user.click(dialog().getByRole('button', { name: 'Przesuń wyżej: Dania główne' }));
		await backend.settled();

		expect(backend.requests('PUT', '/menu/type/order').map((request) => request.body)).toEqual([[2, 1]]);
		expect(typeNames()).toEqual(['Dania główne', 'Zupy']);
	});

	it('moves a type down', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/order').reply(200, [MAIN_COURSES, aType()]);

		await user.click(dialog().getByRole('button', { name: 'Przesuń niżej: Zupy' }));
		await backend.settled();

		expect(backend.requests('PUT', '/menu/type/order').map((request) => request.body)).toEqual([[2, 1]]);
	});

	it('cannot move the first type up or the last one down', async () => {
		await openTypesDialog(userEvent.setup());

		expect(dialog().getByRole('button', { name: 'Przesuń wyżej: Zupy' })).toBeDisabled();
		expect(dialog().getByRole('button', { name: 'Przesuń niżej: Dania główne' })).toBeDisabled();
	});

	it('keeps the order and says why when the backend refuses a move', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/order').reply(400, { type: 'errors.dishType.orderOutdated' });

		await user.click(dialog().getByRole('button', { name: 'Przesuń niżej: Zupy' }));
		await backend.settled();

		expect(typeNames()).toEqual(['Zupy', 'Dania główne']);
		expect(dialog().getByRole('alert')).toHaveTextContent(
			'Lista typów posiłków zmieniła się w międzyczasie. Odśwież stronę i spróbuj ponownie',
		);
	});

	it('sends one move at a time', async () => {
		const user = userEvent.setup({ delay: null });
		const backend = await openTypesDialog(user);

		backend.on('PUT', '/menu/type/order').reply(200, [MAIN_COURSES, aType()]);

		await user.dblClick(dialog().getByRole('button', { name: 'Przesuń niżej: Zupy' }));
		await backend.settled();

		expect(backend.requests('PUT', '/menu/type/order').length).toBe(1);
	});

	it('sends a new meal type to the backend', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('POST', TYPES).reply(200, BEVERAGES);

		await user.type(dialog().getByPlaceholderText('Wpisz nazwę nowego typu (polski)'), 'Napoje');
		await user.type(dialog().getByPlaceholderText('Wpisz nazwę nowego typu (angielski)'), 'Beverages');
		await user.click(dialog().getByRole('button', { name: 'Dodaj typ' }));
		await backend.settled();

		expect(backend.requests('POST', TYPES).map((request) => request.body)).toEqual([
			{ names: { PL: 'Napoje', EN: 'Beverages' } },
		]);
	});

	it('lists the new meal type the backend returns', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('POST', TYPES).reply(200, BEVERAGES);

		await user.type(dialog().getByPlaceholderText('Wpisz nazwę nowego typu (polski)'), 'Napoje');
		await user.click(dialog().getByRole('button', { name: 'Dodaj typ' }));
		await backend.settled();

		expect(dialog().queryByRole('button', { name: 'Zmień nazwę typu: Napoje' })).toBeInTheDocument();
	});

	it("shows the backend's message when it refuses a new meal type", async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('POST', TYPES).reply(400, { 'names[PL]': 'errors.dishType.nameTaken' });

		await user.type(dialog().getByPlaceholderText('Wpisz nazwę nowego typu (polski)'), 'Zupy');
		await user.click(dialog().getByRole('button', { name: 'Dodaj typ' }));
		await backend.settled();

		expect(dialog().queryByText('Typ posiłku o podanej nazwie już istnieje')).toBeInTheDocument();
	});

	it('shows its own message in the dialog, not the general one, when the server fails to add a type', async () => {
		const user = userEvent.setup();
		const backend = await openTypesDialog(user);

		backend.on('POST', TYPES).reply(500, aServerError());

		await user.type(dialog().getByPlaceholderText('Wpisz nazwę nowego typu (polski)'), 'Napoje');
		await user.click(dialog().getByRole('button', { name: 'Dodaj typ' }));
		await backend.settled();

		expect(dialog().getByRole('alert')).toHaveTextContent('Nie udało się zapisać typu.');
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it("lists each season's meals under their types", async () => {
		const user = userEvent.setup();

		await openMenuPage();

		await openPanel(user, 'Menu zimowe', 'Zupy');

		expect(panel('Menu zimowe', 'Zupy').queryByText('Żurek')).toBeInTheDocument();
	});

	it("removes a meal from a season's menu", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/1?meal=1').reply(200, null);
		await openPanel(user, 'Menu zimowe', 'Zupy');

		await user.click(panel('Menu zimowe', 'Zupy').getByRole('button', { name: 'Usuń z menu: Żurek' }));
		await backend.settled();

		expect(backend.requests('DELETE', '/menu/1?meal=1').length).toBe(1);
		expect(panel('Menu zimowe', 'Zupy').queryByText('Żurek')).not.toBeInTheDocument();
	});

	it("sends a meal added to a season's menu by its name", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('POST', MENU).reply(200, { id: 2, name: 'Pierogi ruskie' });

		await addToMenu(user, backend, 'Menu zimowe', 'Dania główne', 'Pierogi ruskie');

		expect(backend.requests('POST', MENU).map((request) => request.body)).toEqual([
			{ meal: 'Pierogi ruskie', menuId: 1 },
		]);
	});

	it('lists the meal the backend added to the menu', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('POST', MENU).reply(200, { id: 2, name: 'Pierogi ruskie' });
		backend.on('GET', '/menu/all').reply(200, [WINTER_WITH_PIEROGI, ...MENUS.slice(1)]);

		await addToMenu(user, backend, 'Menu zimowe', 'Dania główne', '2');

		expect(panel('Menu zimowe', 'Dania główne').queryByText('Pierogi ruskie')).toBeInTheDocument();
	});

	it("keeps each panel's add field to itself", async () => {
		const user = userEvent.setup();

		await openMenuPage();
		await openPanel(user, 'Menu zimowe', 'Zupy');
		await openPanel(user, 'Menu wiosenne', 'Zupy');

		await user.type(panel('Menu zimowe', 'Zupy').getByPlaceholderText('Nazwa lub id potrawy'), 'Barszcz');

		expect(
			asInstance(panel('Menu wiosenne', 'Zupy').getByPlaceholderText('Nazwa lub id potrawy'), HTMLInputElement)
				.value,
		).toBe('');
	});

	it("shows a refused addition's message only in its own panel", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('POST', MENU).reply(400, { meal: 'errors.dish.alreadyOnMenu' });
		await openPanel(user, 'Menu wiosenne', 'Zupy');

		await addToMenu(user, backend, 'Menu zimowe', 'Zupy', 'Żurek');

		expect([
			panel('Menu zimowe', 'Zupy').queryByText(TAKEN) !== null,
			panel('Menu wiosenne', 'Zupy').queryByText(TAKEN) !== null,
		]).toEqual([true, false]);
	});

	it('shows a general message in the panel when the backend refuses an addition without a reason', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('POST', MENU).reply(400, null);

		await addToMenu(user, backend, 'Menu zimowe', 'Zupy', 'Barszcz');

		expect(panel('Menu zimowe', 'Zupy').queryByText('Nie udało się dodać posiłku do menu.')).toBeInTheDocument();
	});

	it('shows only the general message, not one in the panel, when the server fails an addition', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('POST', MENU).reply(500, null);

		await addToMenu(user, backend, 'Menu zimowe', 'Zupy', 'Barszcz');

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(
			panel('Menu zimowe', 'Zupy').queryByText('Nie udało się dodać posiłku do menu.'),
		).not.toBeInTheDocument();
	});

	it("lists a meal added from another type's panel under its own type", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('POST', MENU).reply(200, { id: 2, name: 'Pierogi ruskie' });
		backend.on('GET', '/menu/all').reply(200, [WINTER_WITH_PIEROGI, ...MENUS.slice(1)]);

		await addToMenu(user, backend, 'Menu zimowe', 'Zupy', 'Pierogi ruskie');
		await openPanel(user, 'Menu zimowe', 'Dania główne');

		expect([
			panel('Menu zimowe', 'Zupy').queryByText('Pierogi ruskie') !== null,
			panel('Menu zimowe', 'Dania główne').queryByText('Pierogi ruskie') !== null,
		]).toEqual([false, true]);
	});

	it("shows the backend's message in the panel when it refuses to remove a meal from a menu", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/1?meal=1').reply(404, { meal: 'errors.dish.notFound' });
		await openPanel(user, 'Menu zimowe', 'Zupy');

		await user.click(panel('Menu zimowe', 'Zupy').getByRole('button', { name: 'Usuń z menu: Żurek' }));
		await backend.settled();

		expect(
			panel('Menu zimowe', 'Zupy').queryByText('Posiłek o podanym identyfikatorze nie istnieje'),
		).toBeInTheDocument();
	});

	it('shows a general message in the panel when the backend refuses a removal from a menu without a reason', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/1?meal=1').reply(400, null);
		await openPanel(user, 'Menu zimowe', 'Zupy');

		await user.click(panel('Menu zimowe', 'Zupy').getByRole('button', { name: 'Usuń z menu: Żurek' }));
		await backend.settled();

		expect(panel('Menu zimowe', 'Zupy').queryByText('Nie udało się usunąć posiłku z menu.')).toBeInTheDocument();
	});

	it('shows only the general message, not one in the panel, when the server fails a removal from a menu', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('DELETE', '/menu/1?meal=1').reply(500, null);
		await openPanel(user, 'Menu zimowe', 'Zupy');

		await user.click(panel('Menu zimowe', 'Zupy').getByRole('button', { name: 'Usuń z menu: Żurek' }));
		await backend.settled();

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(
			panel('Menu zimowe', 'Zupy').queryByText('Nie udało się usunąć posiłku z menu.'),
		).not.toBeInTheDocument();
	});

	it("opens the winter menu's first panel on every visit", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		answerDashboard(backend, 'null');
		await user.click(screen.getAllByRole('link', { name: 'Panel główny' })[0]);
		await backend.settled();

		await user.click(screen.getByRole('link', { name: 'Menu' }));
		await backend.settled();

		expect(seasonMenu('Menu zimowe').getByRole('button', { name: 'Zupy' }).getAttribute('aria-expanded')).toBe(
			'true',
		);
	});

	it("marks the meal's type, name and price as required", async () => {
		const user = userEvent.setup();

		await openNewMealDialog(user);

		const required = [
			dialog().getByRole('combobox', { name: 'Typ posiłku' }),
			dialog().getByLabelText('Nazwa posiłku'),
			dialog().getByLabelText('Cena posiłku'),
		].map((field) => field.hasAttribute('required'));

		expect(required).toEqual([true, true, true]);
	});

	it("shows the required-name message once the meal's emptied name is left", async () => {
		const user = userEvent.setup();

		await openNewMealDialog(user);

		await user.type(dialog().getByLabelText('Nazwa posiłku'), 'B');
		await user.clear(dialog().getByLabelText('Nazwa posiłku'));
		await user.tab();

		expect(dialog().queryByText('Nazwa posiłku jest wymagana')).toBeInTheDocument();
	});

	it("shows no message while the meal's emptied name still has the focus", async () => {
		const user = userEvent.setup();

		await openNewMealDialog(user);

		await user.type(dialog().getByLabelText('Nazwa posiłku'), 'B');
		await user.clear(dialog().getByLabelText('Nazwa posiłku'));

		expect(dialog().queryByText('Nazwa posiłku jest wymagana')).not.toBeInTheDocument();
	});

	it('shows no error summary while only a correctly filled field has been left', async () => {
		const user = userEvent.setup();

		await openNewMealDialog(user);

		const types = dialog().getByRole('combobox', { name: 'Typ posiłku' });

		await user.click(types);
		await user.selectOptions(types, within(types).getByRole('option', { name: 'Zupy' }));
		await user.click(dialog().getByLabelText('Nazwa posiłku'));

		expect(dialog().queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it("shows the meal dialog's error summary once an emptied field is left", async () => {
		const user = userEvent.setup();

		await openNewMealDialog(user);

		await user.type(dialog().getByLabelText('Nazwa posiłku'), 'B');
		await user.clear(dialog().getByLabelText('Nazwa posiłku'));
		await user.tab();

		expect(dialog().queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the type when an empty new meal is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewMealDialog(user);

		await saveMeal(user, backend);

		expect(dialog().getByRole('combobox', { name: 'Typ posiłku' })).toHaveFocus();
	});

	it('puts the focus on the price when it is the only field with an error', async () => {
		const user = userEvent.setup();
		const backend = await openNewMealDialog(user);

		await fillMeal(user, { ...NEW_MEAL, price: '-1' });
		await saveMeal(user, backend);

		expect(dialog().getByLabelText('Cena posiłku')).toHaveFocus();
	});

	it('disables Zapisz in the meal dialog while the meal is being saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewMealDialog(user);
		const answer = backend.on('POST', ADD_MEAL).replyLater(200, null);

		await fillMeal(user, NEW_MEAL);
		await saveMeal(user, backend);

		expect(dialog().getByRole('button', { name: 'Zapisz' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it("shows the backend's message about the price under the price", async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(400, { price: 'test.priceTooHigh' });

		await saveMeal(user, backend);

		const priceGroup = within(asInstance(dialog().getByText('Cena posiłku').parentElement, HTMLElement));

		expect(priceGroup.queryByText('Cena jest za wysoka')).toBeInTheDocument();
	});

	it("shows the backend's message about an ingredient under that ingredient", async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(400, { 'ingredients[1].amount': 'test.amountTooLarge' });

		await saveMeal(user, backend);

		const secondRow = dialog().getAllByPlaceholderText('Wpisz nazwę składnika')[1].parentElement?.parentElement;

		expect(within(asInstance(secondRow, HTMLElement)).queryByText('Ilość jest za duża')).toBeInTheDocument();
	});

	it("shows the backend's message about a field the meal dialog does not have under Zapisz", async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(400, { mealId: 'test.noDish' });

		await saveMeal(user, backend);

		expect(dialog().queryByText('Posiłek nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the dialog's summary once the rejected name is changed", async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(400, { name: 'test.dishNameTaken' });
		await saveMeal(user, backend);

		await user.type(dialog().getByLabelText('Nazwa posiłku'), 'x');

		expect(dialog().queryByText('Posiłek o tej nazwie już istnieje')).not.toBeInTheDocument();
		expect(dialog().queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('saves the meal again only once the rejected name is changed, putting the focus there until then', async () => {
		const user = userEvent.setup();
		const backend = await openMealDialog(user);

		backend.on('PATCH', UPDATE_MEAL).reply(400, { name: 'test.dishNameTaken' });
		await saveMeal(user, backend);

		await saveMeal(user, backend);

		expect(backend.requests('PATCH', UPDATE_MEAL)).toHaveLength(1);
		expect(dialog().getByLabelText('Nazwa posiłku')).toHaveFocus();
	});

	it("names the types and the meals' types in English once the language is switched", async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('GET', TYPES).reply(200, [aType({ name: 'Soups' })]);
		backend.on('POST', MEAL_LIST).reply(200, { totalElements: 1, meals: [{ ...ZUREK, type: 'Soups' }] });
		backend.on('GET', '/menu/unit/').reply(200, [{ id: 1, name: 'g' }]);

		await switchToEnglish(user, backend);

		expect(screen.queryByRole('option', { name: 'Soups' })).toBeInTheDocument();
		expect(within(screen.getByRole('row', { name: /Żurek/ })).queryByText('Soups')).toBeInTheDocument();
		expect(backend.requests('GET', '/menu/unit/').length).toBe(2);
	});

	it('says there are no meals and how to add one when the list is empty', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('POST', MEAL_LIST).reply(200, { totalElements: 0, meals: [] });
		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(screen.queryByText('Brak posiłków')).toBeInTheDocument();
		expect(screen.queryByText('Nową pozycję dodasz przyciskiem „Dodaj nowy posiłek”.')).toBeInTheDocument();
		expect(screen.queryByLabelText('Previous')).not.toBeInTheDocument();
	});

	it('says when no meals match the filters, and clears the filters', async () => {
		const user = userEvent.setup();
		const backend = await openMenuPage();

		backend.on('POST', MEAL_LIST).reply(200, { totalElements: 0, meals: [] });
		await user.type(screen.getByPlaceholderText('Nazwa dania bądź napoju'), 'Bigos');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		const message = screen.queryByText('Żaden posiłek nie pasuje do filtrów');

		backend.on('POST', MEAL_LIST).reply(200, { totalElements: 1, meals: [ZUREK] });
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
		await backend.settled();

		expect(message).not.toBeNull();
		expect(message).not.toBeInTheDocument();
		expect(screen.getByPlaceholderText('Nazwa dania bądź napoju')).toHaveDisplayValue('');
		expect(screen.queryByRole('row', { name: /Żurek/ })).toBeInTheDocument();
	});
});
