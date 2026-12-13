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
      replies.on('GET', TODAYS_RESERVATIONS).reply(200, []);
    },
  });
  return backend;
}

describe('Worker reservations page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('asks for today\'s reservations as a calendar day when it opens', async () => {
    const backend = await openReservationsPage();

    expect(backend.requests('GET', TODAYS_RESERVATIONS).length).toBe(1);
  });
});
