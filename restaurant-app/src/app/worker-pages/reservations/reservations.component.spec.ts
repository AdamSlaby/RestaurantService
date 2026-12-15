import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aReservationInfo, aReservationShortInfo, ReservationShortInfoReply} from '../../../testing/builders/reservation';
import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession, StoredSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

/** Today's local calendar day as the page sends it: UTC midnight of that day. */
function todayAsSent(): string {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString();
}

const TODAYS_RESERVATIONS = `/restaurant/reservation/list?date=${todayAsSent()}&restaurant=1`;
const PICKED_DAYS_RESERVATIONS = '/restaurant/reservation/list?date=2026-12-20T00:00:00.000Z&restaurant=1';
const MANAGER = aSession({role: 'manager', restaurantId: '1'});

const STARTED = aReservationShortInfo({id: 7, tableIds: [1], fromHour: '2020-12-01T12:00:00', toHour: '2020-12-01T14:00:00'});
const EVENING = aReservationShortInfo({id: 8, tableIds: [3]});
const LATE = aReservationShortInfo({id: 9, tableIds: [4], fromHour: '2099-12-31T20:00:00', toHour: '2099-12-31T22:30:00'});

async function openReservationsPage(
  reservations: ReservationShortInfoReply[] = [STARTED, EVENING, LATE], session: StoredSession = MANAGER,
): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/reservations', {
    session,
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('GET', TODAYS_RESERVATIONS).reply(200, reservations);
    },
  });
  backend.on('GET', '/restaurant/reservation/info/8').reply(200, aReservationInfo());
  return backend;
}

function shownIds(): string[] {
  return screen.queryAllByRole('rowheader').map(cell => cell.textContent?.trim() ?? '');
}

async function pickDay(user: User, backend: FakeBackend, day: string): Promise<void> {
  await user.tripleClick(screen.getByRole('textbox', {name: 'Dzień rezerwacji'}));
  await user.paste(day);
  await backend.settled();
}

async function viewDetails(user: User, backend: FakeBackend, id: number): Promise<void> {
  await user.click(screen.getByRole('button', {name: `Zobacz detale rezerwacji ${id}`}));
  await backend.settled();
}

function detail(label: string): string | undefined {
  return within(screen.getByRole('dialog')).getByText(label).nextElementSibling?.textContent?.replace(/\s+/g, ' ').trim();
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

    await viewDetails(user, backend, 8);

    expect(screen.queryByRole('dialog', {name: 'Detale rezerwacji'})).not.toBeNull();
  });

  it('names the removal dialog after its question', async () => {
    const user = userEvent.setup();
    await openReservationsPage();

    await user.click(screen.getByRole('button', {name: 'Usuń rezerwację 8'}));

    expect(screen.queryByRole('dialog', {name: 'Czy chcesz usunąć rezerwację o identyfikatorze 8?'})).not.toBeNull();
  });

  it('lists the reservations with their tables and the wall-clock times the backend sends, in every timezone', async () => {
    await openReservationsPage();

    const rows = shownIds().map(id => {
      const row = within(screen.getByRole('rowheader', {name: id}).closest('tr')!);
      return [id, ...row.getAllByRole('cell').slice(0, 3).map(cell => cell.textContent?.trim())];
    });
    expect(rows).toEqual([['7', '1', '12:00', '14:00'], ['8', '3', '19:00', '21:00'], ['9', '4', '20:00', '22:30']]);
  });

  it('asks for the picked day\'s reservations as a calendar day and names it in the heading, in every timezone', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();
    backend.on('GET', PICKED_DAYS_RESERVATIONS).reply(200, [EVENING]);

    await pickDay(user, backend, '2026-12-20');

    expect(backend.requests('GET', PICKED_DAYS_RESERVATIONS).length).toBe(1);
    expect(screen.queryByRole('heading', {name: 'Lista rezerwacji z: 20 grudnia 2026'})).not.toBeNull();
    expect(shownIds()).toEqual(['8']);
  });

  it('shows only the reservations of the typed table', async () => {
    const user = userEvent.setup();
    await openReservationsPage();

    await user.type(screen.getByPlaceholderText('Wpisz numer stolika'), '3');

    expect(shownIds()).toEqual(['8']);
  });

  it('shows only the reservation with the typed id', async () => {
    const user = userEvent.setup();
    await openReservationsPage();

    await user.type(screen.getByPlaceholderText('Wpisz identyfikator rezerwacji'), '9');

    expect(shownIds()).toEqual(['9']);
  });

  it('shows the reservation\'s tables, times and customer in its details', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();

    await viewDetails(user, backend, 8);

    expect(['Numer stolika', 'Rezerwacja od godziny:', 'Rezerwacja do godziny:', 'Imię i nazwisko klienta:', 'Numer telefonu:', 'Adres email:']
      .map(detail)).toEqual(['3', '19:00', '21:00', 'Anna Nowak', '12 345 67 89', 'anna.nowak@example.pl']);
  });

  it('offers removal only for reservations that have not started', async () => {
    await openReservationsPage();

    expect(screen.queryByRole('button', {name: 'Usuń rezerwację 7'})).toBeNull();
    expect(screen.queryByRole('button', {name: 'Usuń rezerwację 9'})).not.toBeNull();
  });

  it('removes a reservation after confirmation', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();
    backend.on('DELETE', '/restaurant/reservation/8').reply(200, null);

    await user.click(screen.getByRole('button', {name: 'Usuń rezerwację 8'}));
    await user.click(screen.getByRole('button', {name: 'Tak'}));
    await backend.settled();

    expect(backend.requests('DELETE', '/restaurant/reservation/8').length).toBe(1);
    expect(shownIds()).toEqual(['7', '9']);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('removes nothing when the removal is cancelled', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();

    await user.click(screen.getByRole('button', {name: 'Usuń rezerwację 8'}));
    await user.click(screen.getByRole('button', {name: 'Anuluj'}));
    await backend.settled();

    expect(backend.requests('DELETE', '/restaurant/reservation/8')).toEqual([]);
    expect(shownIds()).toEqual(['7', '8', '9']);
  });

  // BUG? A refused removal keeps the dialog open without the backend's message.
  it('shows nothing when the backend refuses a removal', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();
    backend.on('DELETE', '/restaurant/reservation/8').reply(400, {reservationId: 'Rezerwacja nie może zostać usunięta.'});

    await user.click(screen.getByRole('button', {name: 'Usuń rezerwację 8'}));
    await user.click(screen.getByRole('button', {name: 'Tak'}));
    await backend.settled();

    expect(screen.queryByRole('dialog')).not.toBeNull();
    expect(screen.queryByText('Rezerwacja nie może zostać usunięta.')).toBeNull();
  });

  // BUG? Removal uses the row's position in the filtered list for the full list too, so another reservation goes from it.
  it('takes another reservation out of the full list when one is removed while filtered', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();
    backend.on('DELETE', '/restaurant/reservation/9').reply(200, null);
    await user.type(screen.getByPlaceholderText('Wpisz numer stolika'), '4');

    await user.click(screen.getByRole('button', {name: 'Usuń rezerwację 9'}));
    await user.click(screen.getByRole('button', {name: 'Tak'}));
    await backend.settled();
    await user.clear(screen.getByPlaceholderText('Wpisz numer stolika'));

    expect(shownIds()).toEqual(['8', '9']);
  });

  // BUG? The removal dialog and the reservation-id filter share one variable, so opening the dialog fills in the filter.
  it('writes the reservation\'s id into the id filter when its removal is cancelled', async () => {
    const user = userEvent.setup();
    await openReservationsPage();

    await user.click(screen.getByRole('button', {name: 'Usuń rezerwację 8'}));
    await user.click(screen.getByRole('button', {name: 'Anuluj'}));

    expect((screen.getByPlaceholderText('Wpisz identyfikator rezerwacji') as HTMLInputElement).value).toBe('8');
    expect(shownIds()).toEqual(['7', '8', '9']);
  });

  // BUG? A newly loaded day keeps the typed table number but shows all of its reservations.
  it('shows the picked day unfiltered while the table filter keeps its number', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();
    backend.on('GET', PICKED_DAYS_RESERVATIONS).reply(200, [EVENING, LATE]);
    await user.type(screen.getByPlaceholderText('Wpisz numer stolika'), '3');

    await pickDay(user, backend, '2026-12-20');

    expect((screen.getByPlaceholderText('Wpisz numer stolika') as HTMLInputElement).value).toBe('3');
    expect(shownIds()).toEqual(['8', '9']);
  });

  // BUG? An emptied day field reaches the service as null, which throws instead of waiting for a day.
  it('throws an error when the day field is emptied', async () => {
    const user = userEvent.setup();
    await openReservationsPage();
    const errors = spyOn(console, 'error');

    await user.clear(screen.getByRole('textbox', {name: 'Dzień rezerwacji'}));

    expect(errors.calls.allArgs().some(args => args.some(arg => arg instanceof TypeError))).toBe(true);
  });

  // BUG? The details call the reservation's id "Identyfikator zamówienia" (order id).
  it('labels the reservation\'s id in its details as an order id', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();

    await viewDetails(user, backend, 8);

    expect(detail('Identyfikator zamówienia')).toBe('8');
  });

  // BUG? With "Wszystkie" the list mixes every restaurant's reservations without saying which restaurant each is in.
  it('asks for every restaurant\'s reservations when an admin sees all restaurants', async () => {
    const {backend} = await renderApp('/admin/reservations', {
      session: aSession({role: 'admin', restaurantId: 'null'}),
      replies: replies => {
        replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
        replies.on('GET', `/restaurant/reservation/list?date=${todayAsSent()}`).reply(200, [EVENING]);
      },
    });

    expect(backend.requests('GET', `/restaurant/reservation/list?date=${todayAsSent()}`).length).toBe(1);
    expect(shownIds()).toEqual(['8']);
  });

  // BUG? Details that cannot be loaded show nothing at all.
  it('shows nothing when a reservation\'s details cannot be loaded', async () => {
    const user = userEvent.setup();
    const backend = await openReservationsPage();
    backend.on('GET', '/restaurant/reservation/info/8').reply(404, {reservationId: 'Rezerwacja o podanym identyfikatorze nie istnieje'});

    await viewDetails(user, backend, 8);

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('Rezerwacja o podanym identyfikatorze nie istnieje')).toBeNull();
  });

  // BUG? Several tables are shown without a space after the comma.
  it('shows several tables without a space after the comma', async () => {
    await openReservationsPage([aReservationShortInfo({tableIds: [1, 2]})]);

    expect(within(screen.getByRole('rowheader', {name: '8'}).closest('tr')!).getAllByRole('cell')[0].textContent?.trim()).toBe('1,2');
  });
});
