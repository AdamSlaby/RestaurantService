import {screen} from '@testing-library/angular';

import {aRestaurantDetails} from '../../../testing/builders/restaurant-details';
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
});
