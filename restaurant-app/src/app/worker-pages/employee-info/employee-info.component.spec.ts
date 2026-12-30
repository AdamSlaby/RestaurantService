import { screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { anEmployeeInfo, aShift, EmployeeInfoReply } from '../../../testing/builders/employee-info';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { currentPage, pageEntry } from '../../../testing/pagination';
import { Queries } from '../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { asInstance, fieldOf, keysOf } from '../../../testing/typed';

type User = ReturnType<typeof userEvent.setup>;

const ADD_EMPLOYEE = '/employee/';
const UPDATE_EMPLOYEE = '/employee/1';

/** A local day as yyyy-mm-dd, `offset` days from today: FullCalendar always opens on the real current week, so shifts are placed today. */
function dayIso(offset = 0): string {
	const day = new Date();

	day.setDate(day.getDate() + offset);

	return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
}

const TODAY = dayIso();

interface TextValues {
	pesel: string;
	firstName: string;
	surname: string;
	phoneNr: string;
	accountNr: string;
	city: string;
	street: string;
	houseNr: string;
	flatNr: string;
	postcode: string;
	employmentDate: string;
	salary: string;
}

const LABELS: Record<keyof TextValues, string> = {
	pesel: 'Numer pesel',
	firstName: 'Imię',
	surname: 'Nazwisko',
	phoneNr: 'Numer telefonu',
	accountNr: 'Numer konta bankowego',
	city: 'Miasto zamieszkania',
	street: 'Ulica:',
	houseNr: 'Numer domu:',
	flatNr: 'Numer mieszkania:',
	postcode: 'Kod pocztowy:',
	employmentDate: 'Data zatrudnienia:',
	salary: 'Pensja:',
};

const FIELD_NAMES: Record<keyof TextValues, string> = {
	pesel: 'PESEL',
	firstName: 'first name',
	surname: 'surname',
	phoneNr: 'phone number',
	accountNr: 'bank account number',
	city: 'city',
	street: 'street',
	houseNr: 'house number',
	flatNr: 'flat number',
	postcode: 'postcode',
	employmentDate: 'employment date',
	salary: 'salary',
};

const NEW_EMPLOYEE: TextValues = {
	pesel: '92051407318',
	firstName: 'Anna',
	surname: 'Nowak',
	phoneNr: '987654321',
	accountNr: '61109010140000071219812874',
	city: 'Kraków',
	street: 'Floriańska',
	houseNr: '12',
	flatNr: '3',
	postcode: '31-019',
	employmentDate: '2026-01-15',
	salary: '5200',
};

async function openEmployeesPage(totalElements = 1): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/employees', {
		session: aSession({ role: 'admin', restaurantId: '1' }),
		replies: (replies) => {
			replies
				.on('GET', '/restaurant/')
				.reply(200, [
					aRestaurantShortInfo({ restaurantId: 1, city: 'Kraków', street: 'Floriańska' }),
					aRestaurantShortInfo({ restaurantId: 2, city: 'Warszawa', street: 'Nowy Świat' }),
				]);
			replies.on('GET', '/employee/workstation').reply(200, [
				{ id: 1, name: 'Kelner' },
				{ id: 2, name: 'Kucharz' },
			]);
			replies.on('POST', '/employee/list').reply(200, {
				totalElements,
				employees: [{ id: 1, name: 'Jan', surname: 'Kowalski', workstationId: 1 }],
			});
		},
	});

	return backend;
}

async function openEmployeeDetails(user: User, employee: EmployeeInfoReply = anEmployeeInfo()): Promise<FakeBackend> {
	const backend = await openEmployeesPage();

	backend.on('GET', '/employee/info/1').reply(200, employee);
	await user.click(screen.getByRole('button', { name: 'Edytuj: Jan Kowalski' }));
	await backend.settled();

	return backend;
}

/** The empty form is ready once it has set the new employee to active. */
async function openNewEmployeeForm(user: User, totalElements?: number): Promise<FakeBackend> {
	const backend = await openEmployeesPage(totalElements);

	await user.click(screen.getByRole('button', { name: 'Dodaj nowego pracownika' }));
	await waitFor(() => screen.getByRole('radio', { name: 'TAK', checked: true }));

	return backend;
}

async function choose(user: User, listLabel: string, option: string): Promise<void> {
	const list = screen.getByRole('combobox', { name: listLabel });

	await user.selectOptions(list, within(list).getByRole('option', { name: option }));
}

/** Fills the text fields with `values`; an empty value leaves the field empty. */
async function fillTextFields(user: User, values: TextValues): Promise<void> {
	const fields = keysOf(values);

	for (const field of fields.filter((name) => values[name] !== '')) {
		await user.type(screen.getByLabelText(LABELS[field]), values[field]);
	}
}

/** Clears the field and types `value` into it, unless it is empty. */
async function retype(user: User, label: string, value: string): Promise<void> {
	const field = screen.getByLabelText(label);

	await user.clear(field);

	if (value !== '') {
		await user.type(field, value);
	}
}

async function save(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Zapisz' }));
	await backend.settled();
}

function valueOf(label: string): string {
	return asInstance(screen.getByLabelText(label), HTMLInputElement).value;
}

function chosenOption(listLabel: string): string | undefined {
	const list = screen.getByRole('combobox', { name: listLabel });

	return within(list).getByRole('option', { selected: true }).textContent?.trim();
}

interface Rule {
	field: keyof TextValues;
	problem: string;
	value: string;
	message: string;
}

const RULES: Rule[] = [
	{ field: 'pesel', problem: 'missing', value: '', message: 'Pesel jest wymagany' },
	{ field: 'pesel', problem: '10 digits long', value: '8503121002', message: 'Pesel musi składać się z 11 liczb' },
	{
		field: 'pesel',
		problem: 'one with a wrong check digit',
		value: '85031210021',
		message: 'Pesel jest nieprawidłowy',
	},
	{ field: 'firstName', problem: 'missing', value: '', message: 'Imię jest wymagane' },
	{ field: 'firstName', problem: 'one with a digit', value: 'J4n', message: 'Wpisane imię jest nieprawidłowe' },
	{ field: 'surname', problem: 'missing', value: '', message: 'Nazwisko jest wymagane' },
	{ field: 'surname', problem: 'one ending in a hyphen', value: 'Kowalski-', message: 'Nazwisko jest nieprawidłowe' },
	{ field: 'phoneNr', problem: 'missing', value: '', message: 'Numer telefonu jest wymagany' },
	{ field: 'phoneNr', problem: 'too short', value: '12345', message: 'Numer telefonu jest nieprawidłowy' },
	{ field: 'accountNr', problem: 'missing', value: '', message: 'Numer konta bankowego jest wymagany' },
	{ field: 'accountNr', problem: 'too short', value: '1234', message: 'Numer konta bankowego jest nieprawidłowy' },
	{ field: 'city', problem: 'missing', value: '', message: 'Miasto jest wymagane' },
	{ field: 'city', problem: 'one with a digit', value: 'Kr4ków', message: 'Miasto jest nieprawidłowe' },
	{ field: 'street', problem: 'missing', value: '', message: 'Nazwa ulicy jest wymagana' },
	{ field: 'street', problem: 'too short', value: 'Dł', message: 'Nazwa ulicy jest nieprawidłowa' },
	{ field: 'houseNr', problem: 'missing', value: '', message: 'Numer domu jest wymagany' },
	{ field: 'houseNr', problem: '0', value: '0', message: 'Numer domu jest nieprawidłowy' },
	{ field: 'flatNr', problem: 'missing', value: '', message: 'Numer mieszkania jest wymagany' },
	{ field: 'flatNr', problem: '0', value: '0', message: 'Numer mieszkania jest nieprawidłowy' },
	{ field: 'postcode', problem: 'missing', value: '', message: 'Kod pocztowy jest wymagany' },
	{ field: 'postcode', problem: 'without the hyphen', value: '31147', message: 'Kod pocztowy jest nieprawidłowy' },
	{ field: 'employmentDate', problem: 'missing', value: '', message: 'Data zatrudnienia jest wymagana' },
	{ field: 'salary', problem: 'missing', value: '', message: 'Pensja jest wymagana' },
	{ field: 'salary', problem: '0', value: '0', message: 'Pensja musi być liczbą dodatnią' },
];

const ADD_SHIFT = '/employee/schedule/new';
const UPDATE_SHIFT = '/employee/schedule';
const SHIFT_TODAY = aShift({ id: 7, startShift: `${TODAY}T10:00:00`, endShift: `${TODAY}T18:00:00` });
const SHIFT_TAKEN = 'W wybranej dacie i godzinie już istnieje grafik dla danego pracownika';

function shiftDialog(): Queries {
	return within(screen.getByRole('dialog'));
}

/** Types `time` (hh:mm) into the time picker named `groupName`, replacing what it shows. */
async function setTime(user: User, groupName: string, time: string): Promise<void> {
	const picker = within(shiftDialog().getByRole('group', { name: groupName }));
	const [hours, minutes] = time.split(':');

	await user.clear(picker.getByRole('textbox', { name: 'Hours' }));
	await user.type(picker.getByRole('textbox', { name: 'Hours' }), hours);
	await user.clear(picker.getByRole('textbox', { name: 'Minutes' }));
	await user.type(picker.getByRole('textbox', { name: 'Minutes' }), minutes);
}

interface ShiftValues {
	date: string;
	start: string;
	end: string;
}

/** Fills the open shift dialog (an empty value leaves that field as it is) and sends it. */
async function submitShift(user: User, backend: FakeBackend, values: ShiftValues): Promise<void> {
	if (values.date !== '') {
		await user.clear(shiftDialog().getByLabelText('Data rozpoczęcia'));
		await user.type(shiftDialog().getByLabelText('Data rozpoczęcia'), values.date);
	}

	if (values.start !== '') {
		await setTime(user, 'Godzina rozpoczęcia pracy', values.start);
	}

	if (values.end !== '') {
		await setTime(user, 'Godzina zakończenia pracy', values.end);
	}

	await user.click(shiftDialog().getByRole('button', { name: 'Dodaj' }));
	await backend.settled();
}

async function openDetailsWithShiftToday(user: User): Promise<FakeBackend> {
	return openEmployeeDetails(user, anEmployeeInfo({ schedulesInfo: [SHIFT_TODAY] }));
}

interface ShiftRule {
	problem: string;
	values: ShiftValues;
	message: string;
}

const SHIFT_RULES: ShiftRule[] = [
	{
		problem: 'the date is missing',
		values: { date: '', start: '08:00', end: '12:00' },
		message: 'Data rozpoczęcia pracy jest wymagana',
	},
	{
		problem: 'the date is yesterday',
		values: { date: dayIso(-1), start: '08:00', end: '12:00' },
		message: 'Data rozpoczęcia pracy nie może być z przeszłości.',
	},
	{
		problem: 'the start time is missing',
		values: { date: TODAY, start: '', end: '12:00' },
		message: 'Godzina rozpoczęcia pracy jest wymagana',
	},
	{
		problem: 'the end time is missing',
		values: { date: TODAY, start: '08:00', end: '' },
		message: 'Godzina zakończenia pracy jest wymagana',
	},
];

describe('Employee details', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('names the button that closes the details', async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user);

		expect(screen.queryByRole('button', { name: 'Zamknij informacje o pracowniku' })).toBeInTheDocument();
	});

	it('names the date-picker buttons after their fields', async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user);

		expect(screen.queryByRole('button', { name: 'Wybierz datę zatrudnienia' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Wybierz datę zwolnienia' })).toBeInTheDocument();
	});

	it('names the active-employee choice, and the dismissal date only by its own label', async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user);

		const choice = within(screen.getByRole('radiogroup', { name: 'Pracownik aktywny:' }));

		expect(choice.getAllByRole('radio').length).toBe(2);
		expect(screen.queryByRole('textbox', { name: 'Data zwolnienia:' })).toBeInTheDocument();
	});

	it('names the workstation and restaurant lists by their labels', async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user);

		expect(screen.queryByRole('combobox', { name: 'Stanowisko pracy:' })).toBeInTheDocument();
		expect(screen.queryByRole('combobox', { name: 'Miejsce pracy:' })).toBeInTheDocument();
	});

	it("names a shift's edit and remove buttons after its hours", async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(
			user,
			anEmployeeInfo({
				schedulesInfo: [aShift({ startShift: `${TODAY}T10:00:00`, endShift: `${TODAY}T18:00:00` })],
			}),
		);

		expect(screen.queryByRole('button', { name: 'Edytuj godziny pracy: 10:00 - 18:00' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Usuń godziny pracy: 10:00 - 18:00' })).toBeInTheDocument();
	});

	it("draws an icon on a shift's edit and remove buttons", async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(
			user,
			anEmployeeInfo({
				schedulesInfo: [aShift({ startShift: `${TODAY}T10:00:00`, endShift: `${TODAY}T18:00:00` })],
			}),
		);

		const iconSizes = screen.getAllByRole('button', { name: /(Edytuj|Usuń) godziny pracy/ }).map((button) => {
			const box = button.querySelector('svg path')?.getBoundingClientRect();

			return [Math.ceil(box?.width ?? 0) > 5, Math.ceil(box?.height ?? 0) > 5];
		});

		expect(iconSizes).toEqual([
			[true, true],
			[true, true],
		]);
	});

	it("names the shift dialog's date button and time pickers", async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user);

		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));

		const dialog = within(screen.getByRole('dialog'));

		expect(dialog.queryByRole('button', { name: 'Wybierz datę rozpoczęcia' })).toBeInTheDocument();
		expect(dialog.queryByRole('group', { name: 'Godzina rozpoczęcia pracy' })).toBeInTheDocument();
		expect(dialog.queryByRole('group', { name: 'Godzina zakończenia pracy' })).toBeInTheDocument();
	});

	it("fills the form with the employee's details", async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(
			user,
			anEmployeeInfo({
				shortInfo: { id: 1, name: 'Jan', surname: 'Kowalski', workstationId: 2 },
				pesel: '85031210020',
				phoneNr: '123456789',
				accountNr: '12345678901234567890123456',
				address: { city: 'Kraków', street: 'Długa', houseNr: '5', flatNr: '2', postcode: '31-147' },
				salary: 4500,
				restaurantInfo: { restaurantId: 2, city: 'Warszawa', street: 'Nowy Świat' },
				active: true,
			}),
		);

		expect({
			pesel: valueOf('Numer pesel'),
			firstName: valueOf('Imię'),
			surname: valueOf('Nazwisko'),
			phoneNr: valueOf('Numer telefonu'),
			accountNr: valueOf('Numer konta bankowego'),
			city: valueOf('Miasto zamieszkania'),
			street: valueOf('Ulica:'),
			houseNr: valueOf('Numer domu:'),
			flatNr: valueOf('Numer mieszkania:'),
			postcode: valueOf('Kod pocztowy:'),
			salary: valueOf('Pensja:'),
			workstation: chosenOption('Stanowisko pracy:'),
			restaurant: chosenOption('Miejsce pracy:'),
		}).toEqual({
			pesel: '85031210020',
			firstName: 'Jan',
			surname: 'Kowalski',
			phoneNr: '123456789',
			accountNr: '12345678901234567890123456',
			city: 'Kraków',
			street: 'Długa',
			houseNr: '5',
			flatNr: '2',
			postcode: '31-147',
			salary: '4500',
			workstation: 'Kucharz',
			restaurant: 'Warszawa, ul Nowy Świat',
		});
		expect(screen.queryByRole('radio', { name: 'TAK', checked: true })).toBeInTheDocument();
	});

	it("keeps a new employee's form empty when an earlier employee's details arrive after it was opened", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();
		const earlier = backend.on('GET', '/employee/info/1').replyLater(200, anEmployeeInfo());

		await user.click(screen.getByRole('button', { name: 'Edytuj: Jan Kowalski' }));
		await user.click(screen.getByRole('button', { name: 'Dodaj nowego pracownika' }));
		await backend.settled();
		earlier.release();
		await backend.settled();

		expect(asInstance(screen.getByLabelText('Imię'), HTMLInputElement).value).toBe('');
	});

	it('shows the employment and dismissal days the backend sends', async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user, anEmployeeInfo({ employmentDate: '2024-03-01', dismissalDate: '2024-06-30' }));

		expect([valueOf('Data zatrudnienia:'), valueOf('Data zwolnienia:')]).toEqual(['2024-03-01', '2024-06-30']);
	});

	it('sends the employment and dismissal days unchanged when the employee is saved', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(
			user,
			anEmployeeInfo({ employmentDate: '2024-03-01', dismissalDate: '2024-06-30' }),
		);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(200, null);

		await save(user, backend);

		const days = backend
			.requests('PUT', UPDATE_EMPLOYEE)
			.map((request) => [fieldOf(request.body, 'employmentDate'), fieldOf(request.body, 'dismissalDate')]);

		expect(days).toEqual([['2024-03-01', '2024-06-30']]);
	});

	it('shows an inactive employee as inactive', async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user, anEmployeeInfo({ active: false, dismissalDate: '2025-06-30' }));

		expect(screen.queryByRole('radio', { name: 'NIE', checked: true })).toBeInTheDocument();
	});

	it('keeps an inactive employee inactive when other details are saved', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user, anEmployeeInfo({ active: false }));

		backend.on('PUT', UPDATE_EMPLOYEE).reply(200, null);

		await retype(user, 'Numer telefonu', '987654321');
		await save(user, backend);

		const sent = backend.requests('PUT', UPDATE_EMPLOYEE).map((request) => fieldOf(request.body, 'active'));

		expect(sent).toEqual([false]);
	});

	RULES.forEach((rule) => {
		it(`shows a message and saves nothing when the ${FIELD_NAMES[rule.field]} is ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const backend = await openEmployeeDetails(user);

			await retype(user, LABELS[rule.field], rule.value);
			await save(user, backend);

			expect(screen.queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('PUT', UPDATE_EMPLOYEE)).toEqual([]);
		});
	});

	it('shows a message and saves nothing when a new employee has no workstation', async () => {
		const user = userEvent.setup();
		const backend = await openNewEmployeeForm(user);

		await fillTextFields(user, NEW_EMPLOYEE);
		await choose(user, 'Miejsce pracy:', 'Kraków, ul Floriańska');
		await save(user, backend);

		expect(screen.queryByText('Stanowisko pracy jest wymagane')).toBeInTheDocument();
		expect(backend.requests('POST', ADD_EMPLOYEE)).toEqual([]);
	});

	it('shows a message and saves nothing when a new employee has no workplace', async () => {
		const user = userEvent.setup();
		const backend = await openNewEmployeeForm(user);

		await fillTextFields(user, NEW_EMPLOYEE);
		await choose(user, 'Stanowisko pracy:', 'Kucharz');
		await save(user, backend);

		expect(screen.queryByText('Miejsce pracy jest wymagane')).toBeInTheDocument();
		expect(backend.requests('POST', ADD_EMPLOYEE)).toEqual([]);
	});

	it('sends a new employee to the backend as active', async () => {
		const user = userEvent.setup();
		const backend = await openNewEmployeeForm(user);

		backend.on('POST', ADD_EMPLOYEE).reply(200, { username: 'anowak', password: 'Haslo-123' });

		await fillTextFields(user, NEW_EMPLOYEE);
		await choose(user, 'Stanowisko pracy:', 'Kucharz');
		await choose(user, 'Miejsce pracy:', 'Warszawa, ul Nowy Świat');
		await save(user, backend);

		expect(backend.requests('POST', ADD_EMPLOYEE).map((request) => request.body)).toEqual([
			{
				name: 'Anna',
				surname: 'Nowak',
				workstationId: 2,
				pesel: '92051407318',
				phoneNr: '987654321',
				salary: 5200,
				active: true,
				accountNr: '61109010140000071219812874',
				employmentDate: '2026-01-15',
				dismissalDate: null,
				address: { city: 'Kraków', street: 'Floriańska', houseNr: '12', flatNr: '3', postcode: '31-019' },
				restaurantId: 2,
			},
		]);
	});

	it("shows the new employee's username and password from the backend", async () => {
		const user = userEvent.setup();
		const backend = await openNewEmployeeForm(user);

		backend.on('POST', ADD_EMPLOYEE).reply(200, { username: 'anowak', password: 'Haslo-123' });

		await fillTextFields(user, NEW_EMPLOYEE);
		await choose(user, 'Stanowisko pracy:', 'Kucharz');
		await choose(user, 'Miejsce pracy:', 'Kraków, ul Floriańska');
		await save(user, backend);

		expect(screen.queryByText('Pracownik został dodany')).toBeInTheDocument();
		expect(screen.queryByText('Username: anowak Password: Haslo-123')).toBeInTheDocument();
	});

	it('empties the form without any message and keeps the confirmation after a new employee is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewEmployeeForm(user);

		backend.on('POST', ADD_EMPLOYEE).reply(200, { username: 'anowak', password: 'Haslo-123' });

		await fillTextFields(user, NEW_EMPLOYEE);
		await user.click(screen.getByRole('radio', { name: 'NIE' }));
		await choose(user, 'Stanowisko pracy:', 'Kucharz');
		await choose(user, 'Miejsce pracy:', 'Kraków, ul Floriańska');
		await save(user, backend);

		expect(keysOf(LABELS).filter((field) => valueOf(LABELS[field]) !== '')).toEqual([]);
		expect(screen.getByRole('combobox', { name: 'Stanowisko pracy:' })).not.toHaveDisplayValue('Kucharz');
		expect(screen.getByRole('combobox', { name: 'Miejsce pracy:' })).not.toHaveDisplayValue(/Floriańska/);
		expect(screen.queryByRole('radio', { name: 'TAK', checked: true })).toBeInTheDocument();
		expect(screen.queryByText(/jest wymagan/)).not.toBeInTheDocument();
		expect(screen.queryByText('Username: anowak Password: Haslo-123')).toBeInTheDocument();
	});

	it('keeps the details in the form after an existing employee is saved', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(200, null);

		await retype(user, 'Nazwisko', 'Nowak');
		await save(user, backend);

		expect([valueOf('Imię'), valueOf('Nazwisko')]).toEqual(['Jan', 'Nowak']);
	});

	it('goes back to the first page, where the newest employees are, after a new employee is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewEmployeeForm(user, 25);

		backend.on('POST', ADD_EMPLOYEE).reply(200, { username: 'anowak', password: 'Haslo-123' });
		await user.click(pageEntry('2'));
		await backend.settled();

		await fillTextFields(user, NEW_EMPLOYEE);
		await choose(user, 'Stanowisko pracy:', 'Kucharz');
		await choose(user, 'Miejsce pracy:', 'Kraków, ul Floriańska');
		await save(user, backend);

		expect(backend.requests('POST', '/employee/list').map(({ body }) => fieldOf(body, 'pageNr'))).toEqual([
			0, 1, 0,
		]);
		expect(currentPage()).toBe('1');
	});

	it('loads the employees list again after an employee is changed', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(200, null);

		await retype(user, 'Nazwisko', 'Nowak');
		await save(user, backend);

		expect(backend.requests('POST', '/employee/list').length).toBe(2);
	});

	it("sends an existing employee's changed details to the backend", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(200, null);

		await retype(user, 'Nazwisko', 'Nowak-Kowalska');
		await retype(user, 'Data zatrudnienia:', '2024-04-02');
		await retype(user, 'Data zwolnienia:', '2026-12-31');
		await user.click(screen.getByRole('radio', { name: 'NIE' }));
		await choose(user, 'Stanowisko pracy:', 'Kucharz');
		await save(user, backend);

		expect(backend.requests('PUT', UPDATE_EMPLOYEE).map((request) => request.body)).toEqual([
			{
				name: 'Jan',
				surname: 'Nowak-Kowalska',
				workstationId: 2,
				pesel: '85031210020',
				phoneNr: '123456789',
				salary: 4500,
				active: false,
				accountNr: '12345678901234567890123456',
				employmentDate: '2024-04-02',
				dismissalDate: '2026-12-31',
				address: { city: 'Kraków', street: 'Długa', houseNr: '5', flatNr: '2', postcode: '31-147' },
				restaurantId: 1,
			},
		]);
	});

	it("confirms that an existing employee's details were saved", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(200, null);

		await retype(user, 'Nazwisko', 'Nowak');
		await save(user, backend);

		expect(
			screen.queryByText('Dane zostały zaktualizowane', { selector: '[role=status] > div' }),
		).toBeInTheDocument();
	});

	it('shows the login of an employee whose new position comes with an account', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(200, { username: 'jan-7', password: 'Haslo-123' });

		await save(user, backend);

		expect(screen.queryByText(/jan-7/)).toBeInTheDocument();
		expect(screen.queryByText(/Haslo-123/)).toBeInTheDocument();
	});

	it("shows the backend's message under the field it rejects", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(400, { accountNr: 'errors.employee.accountNrInvalid' });

		await save(user, backend);

		expect(screen.queryByText('Podany numer konta bankowego jest nieprawidłowy')).toBeInTheDocument();
	});

	it('drops the confirmation of a changed employee when a new one is started', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(200, null);
		await save(user, backend);

		await user.click(screen.getByRole('button', { name: 'Dodaj nowego pracownika' }));
		await waitFor(() => screen.getByRole('radio', { name: 'TAK', checked: true }));

		expect(
			screen.queryByText(/dodany|zaktualizowane/, { selector: '[role=status] > div' }),
		).not.toBeInTheDocument();
	});

	it('shows the form error and no confirmation when the backend rejects the employee', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(404, { restaurantId: 'errors.restaurant.notFound' });

		await save(user, backend);

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
		expect(screen.queryByText('Dane zostały zaktualizowane')).not.toBeInTheDocument();
	});

	it("shows the backend's message under the PESEL when the backend rejects it", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(400, { pesel: 'errors.employee.peselInvalid' });

		await save(user, backend);

		expect(screen.queryByText('Podany pesel jest nieprawidłowy')).toBeInTheDocument();
	});

	it("shows the backend's message under the first name when the backend rejects it", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(400, { name: 'errors.name.invalid' });

		await save(user, backend);

		expect(screen.queryByText('Podane imię jest nieprawidłowe')).toBeInTheDocument();
	});

	it('closes the details and keeps the employees list', async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user);

		await user.click(screen.getByRole('button', { name: 'Zamknij informacje o pracowniku' }));

		expect(screen.queryByRole('heading', { name: 'Informacje na temat pracownika' })).not.toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: 'Lista pracowników' })).toBeInTheDocument();
	});

	it("shows only the general message, not the form's error summary, when the server fails to save the employee", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(500, aServerError());

		await save(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});
});

describe('Employee schedule', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('sends a new shift with its wall-clock times', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend
			.on('POST', ADD_SHIFT)
			.reply(200, aShift({ id: 8, startShift: `${TODAY}T08:00:00`, endShift: `${TODAY}T12:30:00` }));

		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));
		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:30' });

		expect(backend.requests('POST', ADD_SHIFT).map((request) => request.body)).toEqual([
			{
				employeeId: 1,
				startShift: `${TODAY}T08:00:00`,
				endShift: `${TODAY}T12:30:00`,
			},
		]);
	});

	it('shows the added shift in the calendar', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend
			.on('POST', ADD_SHIFT)
			.reply(200, aShift({ id: 8, startShift: `${TODAY}T08:00:00`, endShift: `${TODAY}T12:30:00` }));

		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));
		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:30' });

		expect(screen.queryByRole('button', { name: 'Edytuj godziny pracy: 8:00 - 12:30' })).toBeInTheDocument();
	});

	it('closes the shift dialog once the shift is added', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend
			.on('POST', ADD_SHIFT)
			.reply(200, aShift({ id: 8, startShift: `${TODAY}T08:00:00`, endShift: `${TODAY}T12:30:00` }));

		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));
		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:30' });

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Dodaj godziny pracy' })).toBeInTheDocument();
	});

	SHIFT_RULES.forEach((rule) => {
		it(`shows a message and sends nothing when ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const backend = await openEmployeeDetails(user);

			await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));
			await submitShift(user, backend, rule.values);

			expect(shiftDialog().queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', ADD_SHIFT)).toEqual([]);
		});
	});

	it("shows the backend's message in the dialog when the shift overlaps another", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('POST', ADD_SHIFT).reply(400, { startShift: 'errors.schedule.taken' });

		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));
		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:30' });

		expect(shiftDialog().queryByText(SHIFT_TAKEN)).toBeInTheDocument();
	});

	it("shows a rejected shift's form error only in the dialog", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('POST', ADD_SHIFT).reply(400, { startShift: 'errors.schedule.taken' });

		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));
		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:30' });

		expect(shiftDialog().queryByText('Formularz zawiera błędy')).toBeInTheDocument();
		expect(screen.getAllByText('Formularz zawiera błędy').length).toBe(1);
	});

	it('shows its own message in the dialog, not the general one or the form summary, when the server fails to save a shift', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('POST', ADD_SHIFT).reply(500, aServerError());

		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));
		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:30' });

		expect(shiftDialog().getByRole('alert')).toHaveTextContent('Nie udało się zapisać godzin pracy.');
		expect(shiftDialog().queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it("opens the shift dialog without the employee form's errors", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(400, { accountNr: 'errors.employee.accountNrInvalid' });

		await save(user, backend);
		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));

		expect(shiftDialog().queryByRole('heading', { name: 'Dodaj/Zmień godziny pracy' })).toBeInTheDocument();
		expect(shiftDialog().queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it("opens the edit dialog with the shift's date and hours", async () => {
		const user = userEvent.setup();

		await openDetailsWithShiftToday(user);

		await user.click(screen.getByRole('button', { name: 'Edytuj godziny pracy: 10:00 - 18:00' }));

		const start = within(shiftDialog().getByRole('group', { name: 'Godzina rozpoczęcia pracy' }));
		const end = within(shiftDialog().getByRole('group', { name: 'Godzina zakończenia pracy' }));

		expect([
			asInstance(shiftDialog().getByLabelText('Data rozpoczęcia'), HTMLInputElement).value,
			asInstance(start.getByRole('textbox', { name: 'Hours' }), HTMLInputElement).value,
			asInstance(start.getByRole('textbox', { name: 'Minutes' }), HTMLInputElement).value,
			asInstance(end.getByRole('textbox', { name: 'Hours' }), HTMLInputElement).value,
			asInstance(end.getByRole('textbox', { name: 'Minutes' }), HTMLInputElement).value,
		]).toEqual([TODAY, '10', '00', '18', '00']);
	});

	it('sends the edited shift with its id and times', async () => {
		const user = userEvent.setup();
		const backend = await openDetailsWithShiftToday(user);

		backend
			.on('PUT', UPDATE_SHIFT)
			.reply(200, aShift({ id: 7, startShift: `${TODAY}T10:00:00`, endShift: `${TODAY}T20:00:00` }));

		await user.click(screen.getByRole('button', { name: 'Edytuj godziny pracy: 10:00 - 18:00' }));
		await submitShift(user, backend, { date: '', start: '', end: '20:00' });

		expect(backend.requests('PUT', UPDATE_SHIFT).map((request) => request.body)).toEqual([
			{
				id: '7',
				startShift: `${TODAY}T10:00:00`,
				endShift: `${TODAY}T20:00:00`,
			},
		]);
	});

	it('shows the edited shift in the calendar instead of the old one', async () => {
		const user = userEvent.setup();
		const backend = await openDetailsWithShiftToday(user);

		backend
			.on('PUT', UPDATE_SHIFT)
			.reply(200, aShift({ id: 7, startShift: `${TODAY}T10:00:00`, endShift: `${TODAY}T20:00:00` }));

		await user.click(screen.getByRole('button', { name: 'Edytuj godziny pracy: 10:00 - 18:00' }));
		await submitShift(user, backend, { date: '', start: '', end: '20:00' });

		expect(screen.queryByRole('button', { name: 'Edytuj godziny pracy: 10:00 - 20:00' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Edytuj godziny pracy: 10:00 - 18:00' })).not.toBeInTheDocument();
	});

	it('asks the backend to remove the shift', async () => {
		const user = userEvent.setup();
		const backend = await openDetailsWithShiftToday(user);

		backend.on('DELETE', '/employee/schedule/7').reply(200, null);

		await user.click(screen.getByRole('button', { name: 'Usuń godziny pracy: 10:00 - 18:00' }));
		await backend.settled();

		expect(backend.requests('DELETE', '/employee/schedule/7').length).toBe(1);
	});

	it('takes the removed shift off the calendar', async () => {
		const user = userEvent.setup();
		const backend = await openDetailsWithShiftToday(user);

		backend.on('DELETE', '/employee/schedule/7').reply(200, null);

		await user.click(screen.getByRole('button', { name: 'Usuń godziny pracy: 10:00 - 18:00' }));
		await backend.settled();

		expect(screen.queryByRole('button', { name: 'Usuń godziny pracy: 10:00 - 18:00' })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Dodaj godziny pracy' })).toBeInTheDocument();
	});

	it('adds a new shift after the edit dialog was closed by a click outside it', async () => {
		const user = userEvent.setup();
		const backend = await openDetailsWithShiftToday(user);

		backend
			.on('POST', ADD_SHIFT)
			.reply(200, aShift({ id: 8, startShift: `${TODAY}T19:00:00`, endShift: `${TODAY}T21:00:00` }));

		await user.click(screen.getByRole('button', { name: 'Edytuj godziny pracy: 10:00 - 18:00' }));
		await user.click(screen.getByRole('dialog'));
		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));
		await submitShift(user, backend, { date: TODAY, start: '19:00', end: '21:00' });

		expect(backend.requests('POST', ADD_SHIFT).map((request) => request.body)).toEqual([
			{
				employeeId: 1,
				startShift: `${TODAY}T19:00:00`,
				endShift: `${TODAY}T21:00:00`,
			},
		]);
		expect(backend.requests('PUT', UPDATE_SHIFT)).toEqual([]);
	});

	it('opens the add dialog empty after a shift was edited', async () => {
		const user = userEvent.setup();
		const backend = await openDetailsWithShiftToday(user);

		backend
			.on('PUT', UPDATE_SHIFT)
			.reply(200, aShift({ id: 7, startShift: `${TODAY}T10:00:00`, endShift: `${TODAY}T20:00:00` }));

		await user.click(screen.getByRole('button', { name: 'Edytuj godziny pracy: 10:00 - 18:00' }));
		await submitShift(user, backend, { date: '', start: '', end: '20:00' });
		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));

		const start = within(shiftDialog().getByRole('group', { name: 'Godzina rozpoczęcia pracy' }));
		const end = within(shiftDialog().getByRole('group', { name: 'Godzina zakończenia pracy' }));

		expect([
			asInstance(shiftDialog().getByLabelText('Data rozpoczęcia'), HTMLInputElement).value,
			asInstance(start.getByRole('textbox', { name: 'Hours' }), HTMLInputElement).value,
			asInstance(end.getByRole('textbox', { name: 'Hours' }), HTMLInputElement).value,
		]).toEqual(['', '', '']);
	});

	it('edits the same shift again when a rejected edit is corrected and sent again', async () => {
		const user = userEvent.setup();
		const backend = await openDetailsWithShiftToday(user);

		backend.on('PUT', UPDATE_SHIFT).reply(400, { startShift: 'errors.schedule.taken' });

		await user.click(screen.getByRole('button', { name: 'Edytuj godziny pracy: 10:00 - 18:00' }));
		await submitShift(user, backend, { date: '', start: '', end: '20:00' });
		await submitShift(user, backend, { date: '', start: '11:00', end: '' });

		expect(backend.requests('PUT', UPDATE_SHIFT).map((request) => request.body)).toEqual([
			{ id: '7', startShift: `${TODAY}T10:00:00`, endShift: `${TODAY}T20:00:00` },
			{ id: '7', startShift: `${TODAY}T11:00:00`, endShift: `${TODAY}T20:00:00` },
		]);
		expect(backend.requests('POST', ADD_SHIFT)).toEqual([]);
	});
});

/** The field with this label, with its messages: the group its label sits in. */
function fieldGroup(label: string): Queries {
	const field = asInstance(screen.getByLabelText(label), HTMLInputElement);

	return within(asInstance(field.labels?.[0]?.parentElement, HTMLElement));
}

describe('Employee form', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('keeps a first name longer than allowed whole and shows its message instead of cutting it', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		await retype(user, LABELS.firstName, 'a'.repeat(33));
		await save(user, backend);

		expect(screen.getByLabelText(LABELS.firstName)).toHaveValue('a'.repeat(33));
		expect(screen.queryByText('Imię jest za długie. Może mieć maksymalnie 32 znaki')).toBeInTheDocument();
	});

	it("marks the employee's text fields, employment day, workstation, salary and workplace as required", async () => {
		const user = userEvent.setup();

		await openNewEmployeeForm(user);

		const fields = [
			...Object.values(LABELS).map((label) => screen.getByLabelText(label)),
			screen.getByRole('combobox', { name: 'Stanowisko pracy:' }),
			screen.getByRole('combobox', { name: 'Miejsce pracy:' }),
		];

		expect(fields.map((field) => field.hasAttribute('required'))).toEqual(fields.map(() => true));
	});

	it('shows the required-surname message once an emptied surname is left', async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user);

		await user.clear(screen.getByLabelText(LABELS.surname));
		await user.tab();

		expect(fieldGroup(LABELS.surname).queryByText('Nazwisko jest wymagane')).toBeInTheDocument();
	});

	it('shows no message while the emptied surname still has the focus', async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user);

		await user.clear(screen.getByLabelText(LABELS.surname));

		expect(screen.queryByText('Nazwisko jest wymagane')).not.toBeInTheDocument();
	});

	it("shows the form's error summary once an emptied field is left", async () => {
		const user = userEvent.setup();

		await openEmployeeDetails(user);

		await user.clear(screen.getByLabelText(LABELS.surname));
		await user.tab();

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the PESEL when an empty new employee is saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewEmployeeForm(user);

		await save(user, backend);

		expect(screen.getByLabelText(LABELS.pesel)).toHaveFocus();
	});

	it('puts the focus on the salary when it is the only field with an error', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		await retype(user, LABELS.salary, '0');
		await save(user, backend);

		expect(screen.getByLabelText(LABELS.salary)).toHaveFocus();
	});

	it('disables Zapisz while the employee is being saved', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);
		const answer = backend.on('PUT', UPDATE_EMPLOYEE).replyLater(200, null);

		await save(user, backend);

		expect(screen.getByRole('button', { name: 'Zapisz' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it('keeps the fields locked until the employee to edit has arrived', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeesPage();
		const details = backend.on('GET', '/employee/info/1').replyLater(200, anEmployeeInfo());

		await user.click(screen.getByRole('button', { name: 'Edytuj: Jan Kowalski' }));
		await backend.settled();

		const whileLoading = screen.getByLabelText(LABELS.surname).hasAttribute('disabled');

		details.release();
		await backend.settled();

		expect(whileLoading).toBe(true);
		expect(screen.getByLabelText(LABELS.surname)).toBeEnabled();
	});

	const BACKEND_FIELDS: [string, string][] = [
		['accountNr', LABELS.accountNr],
		['address.postcode', LABELS.postcode],
		['salary', LABELS.salary],
	];

	BACKEND_FIELDS.forEach(([backendField, label]) => {
		it(`shows the backend's message about ${backendField} under its field`, async () => {
			const user = userEvent.setup();
			const backend = await openEmployeeDetails(user);

			backend.on('PUT', UPDATE_EMPLOYEE).reply(400, { [backendField]: 'test.fieldRejected' });

			await save(user, backend);

			expect(fieldGroup(label).queryByText('Pole odrzucone przez serwer')).toBeInTheDocument();
		});
	});

	it("shows the backend's message about a field the form does not have under Zapisz", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(400, { employeeId: 'test.noEmployee' });

		await save(user, backend);

		expect(screen.queryByText('Pracownik nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the error summary once the rejected field is changed", async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(400, { surname: 'test.surnameTooLong' });
		await save(user, backend);

		await user.type(screen.getByLabelText(LABELS.surname), 'x');

		expect(screen.queryByText('Nazwisko jest za długie')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('saves again only once the rejected field is changed, putting the focus there until then', async () => {
		const user = userEvent.setup();
		const backend = await openEmployeeDetails(user);

		backend.on('PUT', UPDATE_EMPLOYEE).reply(400, { surname: 'test.surnameTooLong' });
		await save(user, backend);

		await save(user, backend);

		expect(backend.requests('PUT', UPDATE_EMPLOYEE)).toHaveLength(1);
		expect(screen.getByLabelText(LABELS.surname)).toHaveFocus();
	});
});

describe('Shift dialog', () => {
	afterEach(() => expectNoUnansweredRequests());

	async function openNewShiftDialog(user: User): Promise<FakeBackend> {
		const backend = await openEmployeeDetails(user);

		await user.click(screen.getByRole('button', { name: 'Dodaj godziny pracy' }));

		return backend;
	}

	it("marks the shift's date as required", async () => {
		const user = userEvent.setup();

		await openNewShiftDialog(user);

		expect(shiftDialog().getByLabelText('Data rozpoczęcia')).toBeRequired();
	});

	it('shows the required-date message once an emptied date is left', async () => {
		const user = userEvent.setup();

		await openNewShiftDialog(user);

		await user.type(shiftDialog().getByLabelText('Data rozpoczęcia'), '2');
		await user.clear(shiftDialog().getByLabelText('Data rozpoczęcia'));
		await user.tab();

		expect(shiftDialog().queryByText('Data rozpoczęcia pracy jest wymagana')).toBeInTheDocument();
	});

	it('shows no message while the emptied date still has the focus', async () => {
		const user = userEvent.setup();

		await openNewShiftDialog(user);

		await user.type(shiftDialog().getByLabelText('Data rozpoczęcia'), '2');
		await user.clear(shiftDialog().getByLabelText('Data rozpoczęcia'));

		expect(shiftDialog().queryByText('Data rozpoczęcia pracy jest wymagana')).not.toBeInTheDocument();
	});

	it("shows the dialog's error summary once an emptied field is left", async () => {
		const user = userEvent.setup();

		await openNewShiftDialog(user);

		await user.type(shiftDialog().getByLabelText('Data rozpoczęcia'), '2');
		await user.clear(shiftDialog().getByLabelText('Data rozpoczęcia'));
		await user.tab();

		expect(shiftDialog().queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the date when an empty shift is sent', async () => {
		const user = userEvent.setup();
		const backend = await openNewShiftDialog(user);

		await submitShift(user, backend, { date: '', start: '', end: '' });

		expect(shiftDialog().getByLabelText('Data rozpoczęcia')).toHaveFocus();
	});

	it('disables Dodaj while the shift is being saved', async () => {
		const user = userEvent.setup();
		const backend = await openNewShiftDialog(user);
		const answer = backend
			.on('POST', ADD_SHIFT)
			.replyLater(200, aShift({ id: 8, startShift: `${TODAY}T08:00:00`, endShift: `${TODAY}T12:00:00` }));

		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:00' });

		expect(shiftDialog().getByRole('button', { name: 'Dodaj' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it("shows the backend's message about the end under the end time", async () => {
		const user = userEvent.setup();
		const backend = await openNewShiftDialog(user);

		backend.on('POST', ADD_SHIFT).reply(400, { endShift: 'test.endBeforeStart' });

		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:00' });

		const endGroup = shiftDialog().getByRole('group', { name: 'Godzina zakończenia pracy' }).parentElement;

		expect(
			within(asInstance(endGroup, HTMLElement)).queryByText('Koniec pracy musi być po jej początku'),
		).toBeInTheDocument();
	});

	it("shows the backend's message about a field the dialog does not have under Dodaj", async () => {
		const user = userEvent.setup();
		const backend = await openNewShiftDialog(user);

		backend.on('POST', ADD_SHIFT).reply(400, { employeeId: 'test.noEmployee' });

		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:00' });

		expect(shiftDialog().queryByText('Pracownik nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the dialog's summary once the rejected time is changed", async () => {
		const user = userEvent.setup();
		const backend = await openNewShiftDialog(user);

		backend.on('POST', ADD_SHIFT).reply(400, { startShift: 'errors.schedule.taken' });
		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:00' });

		await setTime(user, 'Godzina rozpoczęcia pracy', '09:00');

		expect(shiftDialog().queryByText(SHIFT_TAKEN)).not.toBeInTheDocument();
		expect(shiftDialog().queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('sends the shift again only once the rejected time is changed', async () => {
		const user = userEvent.setup();
		const backend = await openNewShiftDialog(user);

		backend.on('POST', ADD_SHIFT).reply(400, { startShift: 'errors.schedule.taken' });
		await submitShift(user, backend, { date: TODAY, start: '08:00', end: '12:00' });

		await submitShift(user, backend, { date: '', start: '', end: '' });

		expect(backend.requests('POST', ADD_SHIFT)).toHaveLength(1);
	});
});
