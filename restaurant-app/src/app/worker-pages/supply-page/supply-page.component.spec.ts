import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { aSupply } from '../../../testing/builders/supply';
import { FakeBackend } from '../../../testing/fake-backend';
import { Queries } from '../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { switchToEnglish } from '../../../testing/switch-language';
import { asInstance } from '../../../testing/typed';
import { ADMIN_IN_KRAKOW, chooseGdansk, TWO_RESTAURANTS } from '../../../testing/worker-restaurant';

type User = ReturnType<typeof userEvent.setup>;

const SUPPLIES = '/supply/list/1';
const SUPPLY = '/supply/';
const ADD_SUPPLY = '/supply/';
const NEGATIVE_SHOWN = 'Ilość składnika nie może być liczbą ujemną';

async function openSupplyPage(): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/supply', {
		session: aSession({ role: 'manager', restaurantId: '1' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies
				.on('GET', SUPPLIES)
				.reply(200, [
					aSupply({ ingredientId: 1, quantity: 12.5, unitId: 1 }),
					aSupply({ ingredientId: 2, quantity: 40, unitId: 2 }),
				]);
			replies.on('GET', '/menu/ingredient/map').reply(200, { 1: 'Mąka', 2: 'Ziemniaki' });
			replies.on('GET', '/supply/unit/').reply(200, [
				{ id: 1, name: 'kg' },
				{ id: 2, name: 'szt' },
			]);
		},
	});

	return backend;
}

/** An ingredient's row, found by the name in its second cell. */
function rowOf(name: string): Queries {
	return within(asInstance(screen.getByRole('cell', { name }).closest('tr'), HTMLTableRowElement));
}

function rows(): string[][] {
	const table = within(screen.getByRole('table'));

	return table
		.getAllByRole('row')
		.slice(1)
		.map((row: HTMLElement) => {
			const cells = within(row);

			return [
				cells.getByRole('rowheader').textContent?.trim() ?? '',
				cells.getAllByRole('cell')[0].textContent?.trim() ?? '',
				asInstance(cells.getByRole('spinbutton'), HTMLInputElement).value,
				within(cells.getByRole('combobox')).getByRole('option', { selected: true }).textContent?.trim() ?? '',
			];
		});
}

async function saveRow(user: User, backend: FakeBackend, name: string): Promise<void> {
	await user.click(screen.getByRole('button', { name: `Zapisz: ${name}` }));
	await backend.settled();
}

async function openAddDialog(user: User): Promise<Queries> {
	await user.click(screen.getByRole('button', { name: 'Dodaj nowy składnik' }));

	return within(screen.getByRole('dialog'));
}

interface NewIngredient {
	name: string;
	quantity: string;
	unit: string;
}

/** Fills the dialog; an empty value leaves the field as it is. */
async function fillNewIngredient(user: User, values: NewIngredient): Promise<void> {
	const dialog = within(screen.getByRole('dialog'));

	if (values.name !== '') {
		await user.type(dialog.getByLabelText('Nazwa składnika'), values.name);
	}

	if (values.quantity !== '') {
		await user.type(dialog.getByLabelText('Ilość składnika'), values.quantity);
	}

	if (values.unit !== '') {
		const units = dialog.getByRole('combobox', { name: 'Jednostka miary' });

		await user.selectOptions(units, within(units).getByRole('option', { name: values.unit }));
	}
}

async function saveDialog(user: User, backend: FakeBackend): Promise<void> {
	await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Zapisz' }));
	await backend.settled();
}

const BURAKI: NewIngredient = { name: 'Buraki', quantity: '5', unit: 'kg' };

interface Rule {
	problem: string;
	values: NewIngredient;
	message: string;
}

const RULES: Rule[] = [
	{ problem: 'the name is missing', values: { ...BURAKI, name: '' }, message: 'Nazwa składnika jest wymagana' },
	{
		problem: 'the quantity is missing',
		values: { ...BURAKI, quantity: '' },
		message: 'Ilość składnika jest wymagana',
	},
	{
		problem: 'the quantity is negative',
		values: { ...BURAKI, quantity: '-1' },
		message: 'Ilość składnika nie może być liczbą ujemną',
	},
	{ problem: 'the unit is not chosen', values: { ...BURAKI, unit: '' }, message: 'Jednostka miary jest wymagana' },
];

describe('Supply page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('asks an admin seeing all restaurants to choose one and asks for no stock', async () => {
		const { backend } = await renderApp('/admin/supply', {
			session: aSession({ role: 'admin', restaurantId: 'null' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
				replies.on('GET', '/supply/unit/').reply(200, [{ id: 1, name: 'kg' }]);
			},
		});

		expect(
			screen.queryByText('Wybierz restaurację z listy u góry, aby zobaczyć stan składników.'),
		).toBeInTheDocument();
		expect(backend.requests('GET', '/supply/list/null')).toEqual([]);
	});

	it("names each ingredient's save button after the ingredient", async () => {
		await openSupplyPage();

		expect(screen.queryByRole('button', { name: 'Zapisz: Mąka' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Zapisz: Ziemniaki' })).toBeInTheDocument();
	});

	it("names each ingredient's quantity field and unit list after the ingredient", async () => {
		await openSupplyPage();

		expect(screen.queryByRole('spinbutton', { name: 'Ilość: Mąka' })).toBeInTheDocument();
		expect(screen.queryByRole('combobox', { name: 'Jednostka miary: Mąka' })).toBeInTheDocument();
	});

	it("names the new ingredient dialog's unit list", async () => {
		const user = userEvent.setup();

		await openSupplyPage();

		await user.click(screen.getByRole('button', { name: 'Dodaj nowy składnik' }));

		expect(
			within(screen.getByRole('dialog')).queryByRole('combobox', { name: 'Jednostka miary' }),
		).toBeInTheDocument();
	});

	it("lists each ingredient's id, name, quantity and unit", async () => {
		await openSupplyPage();

		expect(rows()).toEqual([
			['1', 'Mąka', '12.5', 'kg'],
			['2', 'Ziemniaki', '40', 'szt'],
		]);
	});

	it('shows only the ingredients whose name contains the typed text, in any letter case', async () => {
		const user = userEvent.setup();

		await openSupplyPage();

		await user.type(screen.getByPlaceholderText('Wpisz nazwę składnika'), 'ZIEM');

		expect(rows().map((row) => row[1])).toEqual(['Ziemniaki']);
	});

	it("sends an ingredient's changed quantity and unit when its row is saved", async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('PUT', SUPPLY).reply(200, null);

		await user.clear(rowOf('Mąka').getByRole('spinbutton'));
		await user.type(rowOf('Mąka').getByRole('spinbutton'), '15');

		const units = rowOf('Mąka').getByRole('combobox');

		await user.selectOptions(units, within(units).getByRole('option', { name: 'szt' }));
		await saveRow(user, backend, 'Mąka');

		expect(backend.requests('PUT', SUPPLY).map((request) => request.body)).toEqual([
			{ restaurantId: 1, ingredientId: 1, quantity: 15, unitId: 2, ingredientName: 'Mąka' },
		]);
	});

	it("shows the backend's message in the row it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('PUT', SUPPLY).reply(400, { quantity: 'errors.ingredient.amountNegative' });

		await saveRow(user, backend, 'Ziemniaki');

		expect([
			rowOf('Ziemniaki').queryByText(NEGATIVE_SHOWN) !== null,
			rowOf('Mąka').queryByText(NEGATIVE_SHOWN) !== null,
		]).toEqual([true, false]);
	});

	const ROW_FIELDS = [
		{
			field: 'quantity',
			key: 'errors.ingredient.amountRequired',
			message: 'Ilość składnika jest wymagana',
			cell: 'Ilość: Mąka',
			other: 'Jednostka miary: Mąka',
		},
		{
			field: 'unitId',
			key: 'errors.unit.required',
			message: 'Jednostka miary jest wymagana',
			cell: 'Jednostka miary: Mąka',
			other: 'Ilość: Mąka',
		},
	];

	ROW_FIELDS.forEach(({ field, key, message, cell, other }) => {
		it(`shows the backend's message about ${field} in the row's cell of that field`, async () => {
			const user = userEvent.setup();
			const backend = await openSupplyPage();

			backend.on('PUT', SUPPLY).reply(400, { [field]: key });

			await saveRow(user, backend, 'Mąka');

			const cellOf = (name: string): HTMLElement | null =>
				screen.getByRole(/^Ilość/.test(name) ? 'spinbutton' : 'combobox', { name }).closest('td');

			expect([
				cellOf(cell)?.textContent?.includes(message),
				cellOf(other)?.textContent?.includes(message),
			]).toEqual([true, false]);
		});
	});

	it("keeps a row's error under its own ingredient while the list is filtered", async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('PUT', SUPPLY).reply(400, { quantity: 'errors.ingredient.amountNegative' });
		await saveRow(user, backend, 'Mąka');

		const filter = screen.getByPlaceholderText('Wpisz nazwę składnika');

		await user.type(filter, 'Ziem');

		const whileFiltered = rowOf('Ziemniaki').queryByText(NEGATIVE_SHOWN);

		await user.clear(filter);

		expect(whileFiltered).toBeNull();
		expect(rowOf('Mąka').queryByText(NEGATIVE_SHOWN)).toBeInTheDocument();
	});

	it('announces a saved row to screen readers', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('PUT', SUPPLY).reply(200, null);

		await saveRow(user, backend, 'Mąka');

		expect(screen.getByRole('status').textContent?.trim()).toBe('Zapisano: Mąka');
	});

	it('clears the saved announcement when the row is changed again', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('PUT', SUPPLY).reply(200, null);
		await saveRow(user, backend, 'Mąka');

		await user.type(rowOf('Mąka').getByRole('spinbutton'), '0');

		expect(screen.getByRole('status').textContent?.trim()).toBe('');
	});

	RULES.forEach((rule) => {
		it(`shows a message and sends nothing when ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const backend = await openSupplyPage();

			await openAddDialog(user);

			await fillNewIngredient(user, rule.values);
			await saveDialog(user, backend);

			expect(within(screen.getByRole('dialog')).queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', ADD_SUPPLY)).toEqual([]);
		});
	});

	it('sends a new ingredient with its quantity and unit, and closes the dialog', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(200, aSupply({ ingredientId: 3, quantity: 5, unitId: 1 }));
		await openAddDialog(user);

		await fillNewIngredient(user, BURAKI);
		await saveDialog(user, backend);

		expect(backend.requests('POST', ADD_SUPPLY).map((request) => request.body)).toEqual([
			{ restaurantId: '1', ingredientName: 'Buraki', quantity: 5, unitId: 1 },
		]);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it("shows the backend's message under the ingredient name it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(400, { ingredientName: 'errors.supply.alreadyExists' });
		await openAddDialog(user);

		await fillNewIngredient(user, { ...BURAKI, name: 'Mąka' });
		await saveDialog(user, backend);

		expect(
			within(screen.getByRole('dialog')).queryByText('Zaopatrzenie dla tego składnika już istnieje'),
		).toBeInTheDocument();
	});

	it('lists a new ingredient after it is saved', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(200, aSupply({ ingredientId: 3, quantity: 5, unitId: 1 }));
		await openAddDialog(user);

		await fillNewIngredient(user, BURAKI);
		await saveDialog(user, backend);

		expect(rows()).toEqual([
			['1', 'Mąka', '12.5', 'kg'],
			['2', 'Ziemniaki', '40', 'szt'],
			['3', 'Buraki', '5', 'kg'],
		]);
	});

	it('opens the new ingredient dialog empty every time', async () => {
		const user = userEvent.setup();

		await openSupplyPage();
		await openAddDialog(user);
		await fillNewIngredient(user, BURAKI);
		await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Zamknij' }));

		const dialog = await openAddDialog(user);

		expect(dialog.getByLabelText('Nazwa składnika')).toHaveValue('');
	});

	it("opens the new ingredient dialog without an earlier row's error", async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('PUT', SUPPLY).reply(400, { quantity: 'errors.ingredient.amountNegative' });
		await saveRow(user, backend, 'Mąka');

		const dialog = await openAddDialog(user);

		expect(dialog.queryByRole('heading', { name: 'Dodaj nowy składnik' })).toBeInTheDocument();
		expect(dialog.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it("shows the backend's message under the unit it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(404, { unitId: 'test.noUnit' });
		await openAddDialog(user);

		await fillNewIngredient(user, BURAKI);
		await saveDialog(user, backend);

		const unitGroup = within(screen.getByRole('dialog')).getByRole('combobox', { name: 'Jednostka miary' })
			.parentElement?.parentElement;

		expect(
			within(asInstance(unitGroup, HTMLElement)).queryByText('Jednostka o podanej nazwie nie istnieje'),
		).toBeInTheDocument();
	});

	it('shows its own message in the dialog, not the general one or the form summary, when the server fails to add an ingredient', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(500, aServerError());

		const dialog = await openAddDialog(user);

		await fillNewIngredient(user, BURAKI);
		await saveDialog(user, backend);

		expect(dialog.getByRole('alert')).toHaveTextContent('Nie udało się dodać składnika.');
		expect(dialog.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it('sends a new ingredient once when Zapisz is clicked twice in quick succession', async () => {
		const user = userEvent.setup({ delay: null });
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(400, { ingredientName: 'errors.supply.alreadyExists' });
		await openAddDialog(user);
		await fillNewIngredient(user, BURAKI);

		await user.dblClick(within(screen.getByRole('dialog')).getByRole('button', { name: 'Zapisz' }));
		await backend.settled();

		expect(backend.requests('POST', ADD_SUPPLY).length).toBe(1);
	});

	it('asks for the stock again for the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/supply', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('GET', SUPPLIES).reply(200, [aSupply({ ingredientId: 1 })]);
				replies.on('GET', '/menu/ingredient/map').reply(200, { 1: 'Mąka', 2: 'Ziemniaki' });
				replies.on('GET', '/supply/unit/').reply(200, [{ id: 1, name: 'kg' }]);
			},
		});

		backend.on('GET', '/supply/list/2').reply(200, [aSupply({ restaurantId: 2, ingredientId: 2 })]);

		await chooseGdansk(user, backend);

		expect(rows().map((row) => row[1])).toEqual(['Ziemniaki']);
	});

	it("marks the new ingredient's name, quantity and unit as required", async () => {
		const user = userEvent.setup();

		await openSupplyPage();

		const dialog = await openAddDialog(user);

		const required = [
			dialog.getByLabelText('Nazwa składnika'),
			dialog.getByLabelText('Ilość składnika'),
			dialog.getByRole('combobox', { name: 'Jednostka miary' }),
		].map((field) => field.hasAttribute('required'));

		expect(required).toEqual([true, true, true]);
	});

	it("shows the required-name message once the new ingredient's emptied name is left", async () => {
		const user = userEvent.setup();

		await openSupplyPage();

		const dialog = await openAddDialog(user);

		await user.type(dialog.getByLabelText('Nazwa składnika'), 'B');
		await user.clear(dialog.getByLabelText('Nazwa składnika'));
		await user.tab();

		expect(dialog.queryByText('Nazwa składnika jest wymagana')).toBeInTheDocument();
	});

	it("shows no message while the new ingredient's emptied name still has the focus", async () => {
		const user = userEvent.setup();

		await openSupplyPage();

		const dialog = await openAddDialog(user);

		await user.type(dialog.getByLabelText('Nazwa składnika'), 'B');
		await user.clear(dialog.getByLabelText('Nazwa składnika'));

		expect(dialog.queryByText('Nazwa składnika jest wymagana')).not.toBeInTheDocument();
	});

	it("shows the dialog's error summary once an emptied field is left", async () => {
		const user = userEvent.setup();

		await openSupplyPage();

		const dialog = await openAddDialog(user);

		await user.type(dialog.getByLabelText('Nazwa składnika'), 'B');
		await user.clear(dialog.getByLabelText('Nazwa składnika'));
		await user.tab();

		expect(dialog.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the name when an empty new ingredient is saved', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();
		const dialog = await openAddDialog(user);

		await saveDialog(user, backend);

		expect(dialog.getByLabelText('Nazwa składnika')).toHaveFocus();
	});

	it('puts the focus on the unit when it is the only field missing', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();
		const dialog = await openAddDialog(user);

		await fillNewIngredient(user, { ...BURAKI, unit: '' });
		await saveDialog(user, backend);

		expect(dialog.getByRole('combobox', { name: 'Jednostka miary' })).toHaveFocus();
	});

	it('disables Zapisz in the dialog while the new ingredient is being saved', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();
		const answer = backend.on('POST', ADD_SUPPLY).replyLater(200, aSupply({ ingredientId: 3 }));
		const dialog = await openAddDialog(user);

		await fillNewIngredient(user, BURAKI);
		await saveDialog(user, backend);

		expect(dialog.getByRole('button', { name: 'Zapisz' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it("shows the backend's message about the quantity under the new ingredient's quantity", async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(400, { quantity: 'test.amountTooLarge' });

		const dialog = await openAddDialog(user);

		await fillNewIngredient(user, BURAKI);
		await saveDialog(user, backend);

		const quantityGroup = dialog.getByLabelText('Ilość składnika').parentElement?.parentElement;

		expect(within(asInstance(quantityGroup, HTMLElement)).queryByText('Ilość jest za duża')).toBeInTheDocument();
	});

	it("shows the backend's message about a field the dialog does not have under Zapisz", async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(400, { restaurantId: 'test.noRestaurant' });

		const dialog = await openAddDialog(user);

		await fillNewIngredient(user, BURAKI);
		await saveDialog(user, backend);

		expect(dialog.queryByText('Restauracja nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the dialog's summary once the rejected name is changed", async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(400, { ingredientName: 'errors.supply.alreadyExists' });

		const dialog = await openAddDialog(user);

		await fillNewIngredient(user, { ...BURAKI, name: 'Mąka' });
		await saveDialog(user, backend);

		await user.type(dialog.getByLabelText('Nazwa składnika'), 'x');

		expect(dialog.queryByText('Zaopatrzenie dla tego składnika już istnieje')).not.toBeInTheDocument();
		expect(dialog.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('saves the new ingredient again only once the rejected name is changed, putting the focus there until then', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('POST', ADD_SUPPLY).reply(400, { ingredientName: 'errors.supply.alreadyExists' });

		const dialog = await openAddDialog(user);

		await fillNewIngredient(user, { ...BURAKI, name: 'Mąka' });
		await saveDialog(user, backend);

		await saveDialog(user, backend);

		expect(backend.requests('POST', ADD_SUPPLY)).toHaveLength(1);
		expect(dialog.getByLabelText('Nazwa składnika')).toHaveFocus();
	});

	it('names the units in English once the language is switched', async () => {
		const user = userEvent.setup();
		const backend = await openSupplyPage();

		backend.on('GET', '/supply/unit/').reply(200, [
			{ id: 1, name: 'kg' },
			{ id: 2, name: 'pcs' },
		]);

		await switchToEnglish(user, backend);

		expect(rows().map((row) => row[3])).toEqual(['kg', 'pcs']);
	});

	it('says there are no ingredients and how to add one when the stock is empty', async () => {
		await renderApp('/admin/supply', {
			session: aSession({ role: 'manager', restaurantId: '1' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
				replies.on('GET', SUPPLIES).reply(200, []);
				replies.on('GET', '/menu/ingredient/map').reply(200, {});
				replies.on('GET', '/supply/unit/').reply(200, []);
			},
		});

		expect(screen.queryByText('Brak składników')).toBeInTheDocument();
		expect(screen.queryByText('Nową pozycję dodasz przyciskiem „Dodaj nowy składnik”.')).toBeInTheDocument();
	});

	it('does not call the stock empty when the names cannot be loaded', async () => {
		await renderApp('/admin/supply', {
			session: aSession({ role: 'manager', restaurantId: '1' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
				replies.on('GET', SUPPLIES).reply(200, []);
				replies.on('GET', '/menu/ingredient/map').reply(500, null);
				replies.on('GET', '/supply/unit/').reply(200, []);
			},
		});

		expect(screen.queryByText('Brak składników')).not.toBeInTheDocument();
		expect(screen.queryByText('Wczytywanie listy')).not.toBeInTheDocument();
	});

	it('says when no ingredient matches the typed name, and clears the name', async () => {
		const user = userEvent.setup();

		await openSupplyPage();
		await user.type(screen.getByPlaceholderText('Wpisz nazwę składnika'), 'cukier');

		const message = screen.queryByText('Żaden składnik nie pasuje do filtrów');

		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));

		expect(message).not.toBeNull();
		expect(screen.getByPlaceholderText('Wpisz nazwę składnika')).toHaveDisplayValue('');
		expect(rows().map(([, name]) => name)).toEqual(['Mąka', 'Ziemniaki']);
	});
});
