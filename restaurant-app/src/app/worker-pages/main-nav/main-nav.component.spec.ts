import {screen} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aSession} from '../../../testing/builders/session';
import {answerDashboard} from '../../../testing/dashboard';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

const ADMIN_MENU = ['Panel główny', 'Restauracja', 'Zamówienia', 'Rezerwacje', 'Pracownicy', 'Faktury',
  'Zaopatrzenie', 'Aktualności', 'Menu', 'Statystyki'];

async function openDashboardAsAdmin(): Promise<void> {
  await renderApp('/admin/dashboard', {
    session: aSession({role: 'admin', restaurantId: 'null', fullName: 'Jan Kowalski'}),
    replies: backend => answerDashboard(backend, 'null'),
  });
}

describe('Worker navigation', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names every menu link, also while the menu shows only icons', async () => {
    await openDashboardAsAdmin();

    const named = ADMIN_MENU.filter(name => screen.queryAllByRole('link', {name}).length > 0);
    expect(named).toEqual(ADMIN_MENU);
  });

  it('names the logo link after the dashboard it opens', async () => {
    await openDashboardAsAdmin();

    expect(screen.getAllByRole('link', {name: 'Panel główny'}).length).toBe(2);
  });

  it('names the menu toggle after what it does next', async () => {
    const user = userEvent.setup();
    await openDashboardAsAdmin();

    await user.click(screen.getByRole('button', {name: 'Ukryj menu'}));

    expect(screen.queryByRole('button', {name: 'Pokaż menu', expanded: false})).not.toBeNull();
  });

  it('labels the restaurant list', async () => {
    await openDashboardAsAdmin();

    expect(screen.queryByRole('combobox', {name: 'Restauracja'})).not.toBeNull();
  });

  it('names the account menu after the employee', async () => {
    await openDashboardAsAdmin();

    expect(screen.queryByRole('button', {name: 'Konto: Jan Kowalski'})).not.toBeNull();
  });
});
