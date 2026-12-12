import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

/** Today as yyyy-mm-dd: FullCalendar always opens on the real current week, so shifts are placed today. */
function todayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function anEmployeeInfo(): unknown {
  return {
    shortInfo: {id: 1, name: 'Jan', surname: 'Kowalski', workstationId: 1},
    phoneNr: '123456789',
    pesel: '85031210020',
    accountNr: '12345678901234567890123456',
    salary: 4500,
    active: true,
    employmentDate: '2024-03-01',
    dismissalDate: null,
    address: {city: 'Kraków', street: 'Długa', houseNr: '5', flatNr: '2', postcode: '31-147'},
    restaurantInfo: {restaurantId: 1, city: 'Kraków', street: 'Floriańska'},
    schedulesInfo: [{id: 7, startShift: `${todayIso()}T10:00:00`, endShift: `${todayIso()}T18:00:00`}],
  };
}

async function openEmployeeDetails(user: User): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/employees', {
    session: aSession({role: 'manager', restaurantId: '1'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('GET', '/employee/workstation').reply(200, [{id: 1, name: 'Kelner'}, {id: 2, name: 'Kucharz'}]);
      replies.on('POST', '/employee/list').reply(200, {totalElements: 1, employees: [{id: 1, name: 'Jan', surname: 'Kowalski', workstationId: 1}]});
    },
  });
  backend.on('GET', '/employee/info/1').reply(200, anEmployeeInfo());
  await user.click(screen.getByRole('button', {name: 'Edytuj: Jan Kowalski'}));
  await backend.settled();
  return backend;
}

describe('Employee details', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names the button that closes the details', async () => {
    const user = userEvent.setup();
    await openEmployeeDetails(user);

    expect(screen.queryByRole('button', {name: 'Zamknij informacje o pracowniku'})).not.toBeNull();
  });

  it('names the date-picker buttons after their fields', async () => {
    const user = userEvent.setup();
    await openEmployeeDetails(user);

    expect(screen.queryByRole('button', {name: 'Wybierz datę zatrudnienia'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Wybierz datę zwolnienia'})).not.toBeNull();
  });

  it('names the active-employee choice, and the dismissal date only by its own label', async () => {
    const user = userEvent.setup();
    await openEmployeeDetails(user);

    const choice = within(screen.getByRole('radiogroup', {name: 'Pracownik aktywny:'}));
    expect(choice.getAllByRole('radio').length).toBe(2);
    expect(screen.queryByRole('textbox', {name: 'Data zwolnienia:'})).not.toBeNull();
  });

  it('names the workstation and restaurant lists by their labels', async () => {
    const user = userEvent.setup();
    await openEmployeeDetails(user);

    expect(screen.queryByRole('combobox', {name: 'Stanowisko pracy:'})).not.toBeNull();
    expect(screen.queryByRole('combobox', {name: 'Miejsce pracy:'})).not.toBeNull();
  });

  it('names a shift\'s edit and remove buttons after its hours', async () => {
    const user = userEvent.setup();
    await openEmployeeDetails(user);

    expect(screen.queryByRole('button', {name: 'Edytuj godziny pracy: 10:00 - 18:00'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Usuń godziny pracy: 10:00 - 18:00'})).not.toBeNull();
  });

  it('names the shift dialog\'s date button and time pickers', async () => {
    const user = userEvent.setup();
    await openEmployeeDetails(user);

    await user.click(screen.getByRole('button', {name: 'Dodaj godziny pracy'}));

    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.queryByRole('button', {name: 'Wybierz datę rozpoczęcia'})).not.toBeNull();
    expect(dialog.queryByRole('group', {name: 'Godzina rozpoczęcia pracy'})).not.toBeNull();
    expect(dialog.queryByRole('group', {name: 'Godzina zakończenia pracy'})).not.toBeNull();
  });
});
