import {screen} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aReservationInfo, aReservationShortInfo} from '../../../testing/builders/reservation';
import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

/** Today's local calendar day as the page sends it: UTC midnight of that day. */
function todayAsSent(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString();
}

const TODAYS_RESERVATIONS = `/restaurant/reservation/list?date=${todayAsSent()}&restaurant=1`;

async function openReservationsPage(): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/reservations', {
    session: aSession({role: 'manager', restaurantId: '1'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('GET', TODAYS_RESERVATIONS).reply(200, [aReservationShortInfo()]);
    },
  });
  backend.on('GET', '/restaurant/reservation/info/8').reply(200, aReservationInfo());
  return backend;
}

describe('Worker reservations page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('asks for today\'s reservations as a calendar day when it opens', async () => {
    const backend = await openReservationsPage();

    expect(backend.requests('GET', TODAYS_RESERVATIONS).length).toBe(1);
  });

  it('names the day field and its calendar button', async () => {
    await openReservationsPage();

    expect(screen.queryByRole('textbox', {name: 'Dzień rezerwacji'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Wybierz dzień rezerwacji'})).not.toBeNull();
  });

  it('names each reservation\'s actions after the reservation', async () => {
    await openReservationsPage();

    expect(screen.queryByRole('button', {name: 'Zobacz detale rezerwacji 8'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Usuń rezerwację 8'})).not.toBeNull();
  });

  it('names the details dialog after its title', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();

    await user.click(screen.getByRole('button', {name: 'Zobacz detale rezerwacji 8'}));
    await backend.settled();

    expect(screen.queryByRole('dialog', {name: 'Detale rezerwacji'})).not.toBeNull();
  });

  it('names the removal dialog after its question', async () => {
    const user = userEvent.setup();
    await openReservationsPage();

    await user.click(screen.getByRole('button', {name: 'Usuń rezerwację 8'}));

    expect(screen.queryByRole('dialog', {name: 'Czy chcesz usunąć rezerwację o identyfikatorze 8?'})).not.toBeNull();
  });
});
