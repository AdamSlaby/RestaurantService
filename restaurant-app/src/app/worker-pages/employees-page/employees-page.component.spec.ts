import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

const EMPLOYEES = '/employee/list';

const KOWALSKI = {id: 1, name: 'Jan', surname: 'Kowalski', workstationId: 1};
const NOWAK = {id: 2, name: 'Anna', surname: 'Nowak', workstationId: 2};

async function openEmployeesPage(): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/employees', {
    session: aSession({role: 'manager', restaurantId: '1'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('GET', '/employee/workstation').reply(200, [{id: 1, name: 'Kelner'}, {id: 2, name: 'Kucharz'}]);
      replies.on('POST', EMPLOYEES).reply(200, {totalElements: 2, employees: [KOWALSKI, NOWAK]});
    },
  });
  return backend;
}

describe('Employees page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names each employee\'s actions after the employee', async () => {
    await openEmployeesPage();

    const row = within(screen.getByRole('row', {name: /Kowalski/}));
    const actions = ['Zobacz pełne informacje: Jan Kowalski', 'Edytuj: Jan Kowalski', 'Zwolnij: Jan Kowalski']
      .filter(name => row.queryByRole('button', {name}) !== null);
    expect(actions).toEqual(['Zobacz pełne informacje: Jan Kowalski', 'Edytuj: Jan Kowalski', 'Zwolnij: Jan Kowalski']);
  });

  it('labels the status and workstation filters', async () => {
    await openEmployeesPage();

    expect(screen.queryByRole('combobox', {name: 'Status'})).not.toBeNull();
    expect(screen.queryByRole('combobox', {name: 'Stanowisko'})).not.toBeNull();
  });

  it('sorts by a column chosen from the keyboard', async () => {
    const user = userEvent.setup();
    const backend = await openEmployeesPage();

    screen.getByRole('columnheader', {name: 'Nazwisko'}).focus();
    await user.keyboard('{Enter}');
    await backend.settled();

    const sorts = backend.requests('POST', EMPLOYEES).map(request => (request.body as {sortEvent: unknown}).sortEvent);
    expect(sorts).toEqual([null, {column: 'surname', direction: 0}]);
  });

  it('tells screen readers how a column is sorted', async () => {
    const user = userEvent.setup();
    const backend = await openEmployeesPage();

    await user.click(screen.getByRole('columnheader', {name: 'Nazwisko'}));
    await backend.settled();

    expect(screen.getByRole('columnheader', {name: 'Nazwisko'}).getAttribute('aria-sort')).toBe('ascending');
  });

  it('names the dismissal dialog\'s close button in Polish', async () => {
    const user = userEvent.setup();
    await openEmployeesPage();

    await user.click(screen.getByRole('button', {name: 'Zwolnij: Jan Kowalski'}));

    expect(within(screen.getByRole('dialog')).queryByRole('button', {name: 'Zamknij'})).not.toBeNull();
  });
});
