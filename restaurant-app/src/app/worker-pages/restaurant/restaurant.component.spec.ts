import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aRestaurantDetails, anOpeningHours} from '../../../testing/builders/restaurant-details';
import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

async function openRestaurantPage(details = aRestaurantDetails()): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/restaurant', {
    session: aSession({role: 'admin', restaurantId: '1'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('GET', '/restaurant/details/1').reply(200, details);
    },
  });
  return backend;
}

const UPDATE = '/restaurant/1';

/** Hours and minutes shown by a day's opening or closing time picker. */
function timeShown(groupName: string): string {
  const picker = within(screen.getByRole('group', {name: groupName}));
  return [picker.getByRole('textbox', {name: 'Hours'}), picker.getByRole('textbox', {name: 'Minutes'})]
    .map(field => (field as HTMLInputElement).value).join(':');
}

describe('Restaurant page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names each day\'s opening hours and its opening and closing time pickers', async () => {
    await openRestaurantPage();

    expect(screen.queryByRole('group', {name: 'Poniedziałek:'})).not.toBeNull();
    expect(screen.queryByRole('group', {name: 'Poniedziałek: otwarcie'})).not.toBeNull();
    expect(screen.queryByRole('group', {name: 'Niedziela: zamknięcie'})).not.toBeNull();
  });

  it('names each table\'s remove button and the add button', async () => {
    await openRestaurantPage();

    expect(screen.queryByRole('button', {name: 'Usuń stolik nr 1'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Dodaj stolik'})).not.toBeNull();
  });

  it('shows each day\'s opening hours as the wall-clock times the backend sends', async () => {
    await openRestaurantPage(aRestaurantDetails({openingHours: [
      anOpeningHours(1, {fromHour: '2026-12-15T08:30:00', toHour: '2026-12-15T23:15:00'}),
      ...[2, 3, 4, 5, 6, 7].map(day => anOpeningHours(day)),
    ]}));

    expect([timeShown('Poniedziałek: otwarcie'), timeShown('Poniedziałek: zamknięcie')]).toEqual(['08:30', '23:15']);
  });

  it('sends unchanged opening hours back with the same wall-clock times', async () => {
    const user = userEvent.setup();
    const backend = await openRestaurantPage(aRestaurantDetails({openingHours: [
      anOpeningHours(1, {fromHour: '2026-12-15T08:30:00', toHour: '2026-12-15T23:15:00'}),
      ...[2, 3, 4, 5, 6, 7].map(day => anOpeningHours(day)),
    ]}));
    backend.on('PUT', UPDATE).reply(200, null);

    await user.click(screen.getByRole('button', {name: 'Zapisz'}));
    await backend.settled();

    const monday = backend.requests('PUT', UPDATE).map(request => (request.body as {openingHours: {fromHour: string; toHour: string}[]}).openingHours[0]);
    expect(monday.map(day => [day.fromHour, day.toHour])).toEqual([['2026-12-15T08:30:00.000Z', '2026-12-15T23:15:00.000Z']]);
  });
});
