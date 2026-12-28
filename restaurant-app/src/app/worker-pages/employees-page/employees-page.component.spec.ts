import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { currentPage, pageEntry } from '../../../testing/pagination';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { switchToEnglish } from '../../../testing/switch-language';
import { asInstance, fieldOf } from '../../../testing/typed';
import { ADMIN_IN_KRAKOW, chooseGdansk, TWO_RESTAURANTS } from '../../../testing/worker-restaurant';

const EMPLOYEES = '/employee/list';

const KOWALSKI = { id: 1, name: 'Jan', surname: 'Kowalski', workstationId: 1 };
const NOWAK = { id: 2, name: 'Anna', surname: 'Nowak', workstationId: 2 };

async function openEmployeesPage(totalElements = 2): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/employees', {
		session: aSession({ role: 'manager', restaurantId: '1' }),
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('GET', '/employee/workstation').reply(200, [
				{ id: 1, name: 'Kelner' },
				{ id: 2, name: 'Kucharz' },
			]);
			replies.on('POST', EMPLOYEES).reply(200, { totalElements, employees: [KOWALSKI, NOWAK] });
		},
	});

	return backend;
}

type User = ReturnType<typeof userEvent.setup>;

const FIRST_REQUEST = { restaurantId: '1', workstationId: null, active: true, sortEvent: null, pageNr: 0 };

function bodies(backend: FakeBackend): unknown[] {
	return backend.requests('POST', EMPLOYEES).map((request) => request.body);
}

function lastBody(backend: FakeBackend): unknown {
	const all = bodies(backend);

	return all[all.length - 1];
}

async function goToPage(user: User, backend: FakeBackend, page: string): Promise<void> {
	await user.click(pageEntry(page));
	await backend.settled();
}

describe('Employees page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("names each employee's actions after the employee", async () => {
		await openEmployeesPage();

		const row = within(screen.getByRole('row', { name: /Kowalski/ }));
		const actions = [
			'Zobacz pełne informacje: Jan Kowalski',
			'Edytuj: Jan Kowalski',
			'Zwolnij: Jan Kowalski',
		].filter((name) => row.queryByRole('button', { name }) !== null);

		expect(actions).toEqual([
			'Zobacz pełne informacje: Jan Kowalski',
			'Edytuj: Jan Kowalski',
			'Zwolnij: Jan Kowalski',
		]);
	});

	it('labels the status and workstation filters', async () => {
		await openEmployeesPage();

		expect(screen.queryByRole('combobox', { name: 'Status' })).toBeInTheDocument();
		expect(screen.queryByRole('combobox', { name: 'Stanowisko' })).toBeInTheDocument();
	});

	it('sorts by a column chosen from the keyboard', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		screen.getByRole('columnheader', { name: 'Nazwisko' }).focus();
		await user.keyboard('{Enter}');
		await backend.settled();

		const sorts = backend.requests('POST', EMPLOYEES).map((request) => fieldOf(request.body, 'sortEvent'));

		expect(sorts).toEqual([null, { column: 'surname', direction: 0 }]);
	});

	it('tells screen readers how a column is sorted', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		await user.click(screen.getByRole('columnheader', { name: 'Nazwisko' }));
		await backend.settled();

		expect(screen.getByRole('columnheader', { name: 'Nazwisko' }).getAttribute('aria-sort')).toBe('ascending');
	});

	it("names the dismissal dialog's close button in Polish", async () => {
		const user = userEvent.setup();

		await openEmployeesPage();

		await user.click(screen.getByRole('button', { name: 'Zwolnij: Jan Kowalski' }));

		expect(within(screen.getByRole('dialog')).queryByRole('button', { name: 'Zamknij' })).toBeInTheDocument();
	});

	it('lists the employees the backend sends with their workstations', async () => {
		await openEmployeesPage();

		const rows = ['Kowalski', 'Nowak'].map((surname) => {
			const row = within(screen.getByRole('row', { name: new RegExp(surname) }));

			return [row.getByRole('rowheader'), ...row.getAllByRole('cell').slice(0, 3)].map((cell) =>
				cell.textContent?.trim(),
			);
		});

		expect(rows).toEqual([
			['1', 'Kowalski', 'Jan', 'Kelner'],
			['2', 'Nowak', 'Anna', 'Kucharz'],
		]);
	});

	const offered: [string, string[]][] = [
		['admin', ['Kraków, ul Floriańska', 'Kielce, ul Warszawska']],
		['manager', ['Kraków, ul Floriańska']],
	];

	offered.forEach(([role, restaurants]) => {
		it(`offers the ${role} the restaurants they may employ in`, async () => {
			const user = userEvent.setup();

			await renderApp('/admin/employees', {
				session: aSession({ role, restaurantId: '1' }),
				replies: (replies) => {
					replies
						.on('GET', '/restaurant/')
						.reply(200, [
							aRestaurantShortInfo(),
							aRestaurantShortInfo({ restaurantId: 2, city: 'Kielce', street: 'Warszawska' }),
						]);
					replies.on('GET', '/employee/workstation').reply(200, []);
					replies.on('POST', EMPLOYEES).reply(200, { totalElements: 0, employees: [] });
				},
			});
			await user.click(screen.getByRole('button', { name: 'Dodaj nowego pracownika' }));

			const options = within(screen.getByRole('combobox', { name: 'Miejsce pracy:' })).getAllByRole('option');

			expect(options.map((option) => option.textContent.trim())).toEqual(restaurants);
		});
	});

	it('asks for the employees of all restaurants when an admin sees all restaurants', async () => {
		const { backend } = await renderApp('/admin/employees', {
			session: aSession({ role: 'admin', restaurantId: 'null' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
				replies.on('GET', '/employee/workstation').reply(200, [
					{ id: 1, name: 'Kelner' },
					{ id: 2, name: 'Kucharz' },
				]);
				replies.on('POST', EMPLOYEES).reply(200, { totalElements: 0, employees: [] });
			},
		});

		expect(bodies(backend)).toEqual([{ ...FIRST_REQUEST, restaurantId: null }]);
	});

	it("asks for the active employees of the employee's restaurant when it opens", async () => {
		const backend = await openEmployeesPage();

		expect(bodies(backend)).toEqual([FIRST_REQUEST]);
	});

	it('searches by identifier, surname, status and workstation', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		await user.type(screen.getByPlaceholderText('Identyfikator pracownika'), '5');
		await user.type(screen.getByPlaceholderText('Nazwisko pracownika'), 'Now');
		await user.selectOptions(
			screen.getByRole('combobox', { name: 'Status' }),
			screen.getByRole('option', { name: 'Nieaktywny' }),
		);
		await user.selectOptions(
			screen.getByRole('combobox', { name: 'Stanowisko' }),
			screen.getByRole('option', { name: 'Kucharz' }),
		);
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({
			restaurantId: '1',
			employeeId: '5',
			surname: 'Now',
			workstationId: 2,
			active: false,
			sortEvent: null,
			pageNr: 0,
		});
	});

	it('loads the page chosen in the pagination', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage(25);

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({ ...FIRST_REQUEST, pageNr: 1 });
		expect(currentPage()).toBe('2');
	});

	it('sorts descending on the second click on a column and stops sorting on the third', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		await user.click(screen.getByRole('columnheader', { name: 'Imię' }));
		await user.click(screen.getByRole('columnheader', { name: 'Imię' }));
		await user.click(screen.getByRole('columnheader', { name: 'Imię' }));
		await backend.settled();

		expect(bodies(backend).map((body) => fieldOf(body, 'sortEvent'))).toEqual([
			null,
			{ column: 'name', direction: 0 },
			{ column: 'name', direction: 1 },
			{ column: 'name', direction: 2 },
		]);
	});

	it('keeps the sort when another page is loaded', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage(25);

		await user.click(screen.getByRole('columnheader', { name: 'Nazwisko' }));
		await backend.settled();

		await goToPage(user, backend, '2');

		expect(lastBody(backend)).toEqual({
			...FIRST_REQUEST,
			sortEvent: { column: 'surname', direction: 0 },
			pageNr: 1,
		});
	});

	it('clears the arrow of the column sorted before when another column is sorted', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		await user.click(screen.getByRole('columnheader', { name: 'Nazwisko' }));
		await user.click(screen.getByRole('columnheader', { name: 'Imię' }));
		await backend.settled();

		const sorts = ['Nazwisko', 'Imię'].map((name) =>
			screen.getByRole('columnheader', { name }).getAttribute('aria-sort'),
		);

		expect(sorts).toEqual(['none', 'ascending']);
	});

	it('goes back to the first page of the pagination after a search', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage(25);

		await goToPage(user, backend, '2');

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({ ...FIRST_REQUEST, pageNr: 0 });
		expect(currentPage()).toBe('1');
	});

	it("stays on the search's first page when the answer for an earlier page arrives after it", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage(25);

		const pageTwo = backend.on('POST', EMPLOYEES).replyLater(200, { totalElements: 25, employees: [] });

		await goToPage(user, backend, '2');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();
		pageTwo.release();
		await backend.settled();

		expect(currentPage()).toBe('1');
	});

	it("shows the search's results, not an earlier page's answer that arrives after them", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage(25);
		const pageTwo = backend.on('POST', EMPLOYEES).replyLater(200, {
			totalElements: 25,
			employees: [{ id: 9, name: 'Ewa', surname: 'Stara', workstationId: 1 }],
		});

		await goToPage(user, backend, '2');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();
		pageTwo.release();
		await backend.settled();

		expect(screen.queryByRole('row', { name: /Kowalski/ })).toBeInTheDocument();
		expect(screen.queryByRole('row', { name: /Stara/ })).not.toBeInTheDocument();
	});

	it('goes back to the state the page opened in on Reset', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage(25);

		await user.selectOptions(
			screen.getByRole('combobox', { name: 'Status' }),
			screen.getByRole('option', { name: 'Nieaktywny' }),
		);
		await user.click(screen.getByRole('columnheader', { name: 'Nazwisko' }));
		await goToPage(user, backend, '2');

		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(lastBody(backend)).toEqual({
			restaurantId: '1',
			employeeId: null,
			surname: null,
			workstationId: null,
			active: true,
			sortEvent: null,
			pageNr: 0,
		});
		expect(asInstance(screen.getByRole('option', { name: 'Aktywny' }), HTMLOptionElement).selected).toBe(true);
		expect(currentPage()).toBe('1');
		expect(screen.getByRole('columnheader', { name: 'Nazwisko' }).getAttribute('aria-sort')).toBe('none');
	});

	it('asks for confirmation before dismissing an employee', async () => {
		const user = userEvent.setup();

		await openEmployeesPage();

		await user.click(screen.getByRole('button', { name: 'Zwolnij: Jan Kowalski' }));

		expect(
			within(screen.getByRole('dialog')).queryByRole('heading', {
				name: 'Czy zwolnić pracownika o identyfikatorze 1?',
			}),
		).toBeInTheDocument();
	});

	it('dismisses the employee after confirmation and loads the list again', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('DELETE', '/employee/dismiss/1').reply(200, null);

		await user.click(screen.getByRole('button', { name: 'Zwolnij: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(backend.requests('DELETE', '/employee/dismiss/1').length).toBe(1);
		expect(bodies(backend).length).toBe(2);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('keeps the employee when the dismissal is cancelled', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		await user.click(screen.getByRole('button', { name: 'Zwolnij: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Anuluj' }));
		await backend.settled();

		expect(backend.requests('DELETE', '/employee/dismiss/1')).toEqual([]);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('shows why the backend refused the dismissal', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('DELETE', '/employee/dismiss/1').reply(400, { employeeId: 'test.employeeNotDismissible' });

		await user.click(screen.getByRole('button', { name: 'Zwolnij: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(
			within(screen.getByRole('dialog')).queryByText('Pracownik nie może zostać zwolniony'),
		).toBeInTheDocument();
	});

	it('shows a general message when the dismissal fails without a reason', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('DELETE', '/employee/dismiss/1').reply(500, null);

		await user.click(screen.getByRole('button', { name: 'Zwolnij: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(within(screen.getByRole('dialog')).queryByText('Nie udało się zwolnić pracownika.')).toBeInTheDocument();
	});

	it('disables Tak while an employee is being dismissed', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();
		const answer = backend.on('DELETE', '/employee/dismiss/1').replyLater(200, null);

		await user.click(screen.getByRole('button', { name: 'Zwolnij: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it('enables Tak again after a failed dismissal', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('DELETE', '/employee/dismiss/1').reply(500, null);

		await user.click(screen.getByRole('button', { name: 'Zwolnij: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeEnabled();
	});

	it("shows its own message in the dialog, not the server's or the general one, when the server fails the dismissal", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('DELETE', '/employee/dismiss/1').reply(500, aServerError());

		await user.click(screen.getByRole('button', { name: 'Zwolnij: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
			'Nie udało się zwolnić pracownika.',
		);
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it('asks for the employees again for the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/employees', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('GET', '/employee/workstation').reply(200, []);
				replies.on('POST', EMPLOYEES).reply(200, { totalElements: 0, employees: [] });
			},
		});

		await chooseGdansk(user, backend);

		expect(bodies(backend).map((body) => fieldOf(body, 'restaurantId'))).toEqual(['1', '2']);
	});

	it('starts again at the first page for the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/employees', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('GET', '/employee/workstation').reply(200, []);
				replies.on('POST', EMPLOYEES).reply(200, { totalElements: 25, employees: [] });
			},
		});

		await goToPage(user, backend, '2');
		await chooseGdansk(user, backend);

		expect([lastBody(backend), currentPage()]).toEqual([{ ...FIRST_REQUEST, restaurantId: '2' }, '1']);
	});

	it('closes the open employee details when an admin chooses another restaurant', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/employees', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('GET', '/employee/workstation').reply(200, []);
				replies.on('POST', EMPLOYEES).reply(200, { totalElements: 0, employees: [] });
			},
		});

		await user.click(screen.getByRole('button', { name: 'Dodaj nowego pracownika' }));
		await chooseGdansk(user, backend);

		expect(screen.queryByRole('heading', { name: 'Informacje na temat pracownika' })).not.toBeInTheDocument();
	});

	it('names the workstations in English, and sorts the list by it, once the language is switched', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('GET', '/employee/workstation').reply(200, [
			{ id: 1, name: 'Waiter' },
			{ id: 2, name: 'Cook' },
		]);

		await switchToEnglish(user, backend);

		expect(within(screen.getByRole('row', { name: /Kowalski/ })).queryByText('Waiter')).toBeInTheDocument();
		expect(backend.requests('POST', EMPLOYEES).map((request) => request.headers['Accept-Language'])).toEqual([
			'pl',
			'en',
		]);
	});

	it('says there are no employees and how to add one when the list is empty', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('POST', EMPLOYEES).reply(200, { totalElements: 0, employees: [] });
		await user.click(screen.getByRole('button', { name: 'Reset' }));
		await backend.settled();

		expect(screen.queryByText('Brak aktywnych pracowników')).toBeInTheDocument();
		expect(screen.queryByText('Nową pozycję dodasz przyciskiem „Dodaj nowego pracownika”.')).toBeInTheDocument();
		expect(screen.queryByLabelText('Previous')).not.toBeInTheDocument();
	});

	it('says when no employees match the filters, and clears the filters', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('POST', EMPLOYEES).reply(200, { totalElements: 0, employees: [] });
		await user.type(screen.getByPlaceholderText('Nazwisko pracownika'), 'Zieliński');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		const message = screen.queryByText('Żaden pracownik nie pasuje do filtrów');

		backend.on('POST', EMPLOYEES).reply(200, { totalElements: 1, employees: [KOWALSKI] });
		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
		await backend.settled();

		expect(message).not.toBeNull();
		expect(message).not.toBeInTheDocument();
		expect(screen.getByPlaceholderText('Nazwisko pracownika')).toHaveDisplayValue('');
		expect(screen.queryByRole('row', { name: /Kowalski/ })).toBeInTheDocument();
	});

	it('counts the inactive status as a filter', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('POST', EMPLOYEES).reply(200, { totalElements: 0, employees: [] });
		await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Nieaktywny');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		expect(screen.queryByText('Żaden pracownik nie pasuje do filtrów')).toBeInTheDocument();
	});

	it('keeps the message about the filters until the list without them arrives', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();

		backend.on('POST', EMPLOYEES).reply(200, { totalElements: 0, employees: [] });
		await user.type(screen.getByPlaceholderText('Nazwisko pracownika'), 'Zieliński');
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await backend.settled();

		const everyone = backend.on('POST', EMPLOYEES).replyLater(200, { totalElements: 1, employees: [KOWALSKI] });

		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));
		await backend.settled();

		expect(screen.queryByText('Żaden pracownik nie pasuje do filtrów')).toBeInTheDocument();

		everyone.release();
		await backend.settled();
	});

	it('shows that the first list is loading instead of calling it empty', async () => {
		let release = (): void => undefined;
		const { backend } = await renderApp('/admin/employees', {
			session: aSession({ role: 'manager', restaurantId: '1' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
				replies.on('GET', '/employee/workstation').reply(200, []);
				({ release } = replies.on('POST', EMPLOYEES).replyLater(200, { totalElements: 0, employees: [] }));
			},
		});

		const whileLoading = [
			screen.queryByText('Wczytywanie listy'),
			screen.queryByText('Brak aktywnych pracowników'),
		];

		release();
		await backend.settled();
		await screen.findByText('Brak aktywnych pracowników');

		expect(whileLoading.map((shown) => shown !== null)).toEqual([true, false]);
		expect(screen.queryByText('Wczytywanie listy')).not.toBeInTheDocument();
	});

	it('neither loads on nor calls the list empty when it cannot be loaded', async () => {
		await renderApp('/admin/employees', {
			session: aSession({ role: 'manager', restaurantId: '1' }),
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
				replies.on('GET', '/employee/workstation').reply(200, []);
				replies.on('POST', EMPLOYEES).reply(500, null);
			},
		});

		expect(screen.queryByText('Wczytywanie listy')).not.toBeInTheDocument();
		expect(screen.queryByText('Brak aktywnych pracowników')).not.toBeInTheDocument();
	});
});
