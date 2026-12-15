import {screen} from '@testing-library/angular';

import {aRestaurantDetails} from '../../testing/builders/restaurant-details';
import {aRestaurantShortInfo} from '../../testing/builders/restaurant-short-info';
import {aSession} from '../../testing/builders/session';
import {FakeBackend} from '../../testing/fake-backend';
import {PageLoad} from '../../testing/fake-page-navigation';
import {expectNoUnansweredRequests, renderApp} from '../../testing/render-app';

const STATISTICS = '/order/statistic/';
const CHART = {Xlabel: 'Typ zamówienia', Ylabel: 'Liczba zamówień', name: 'Liczba zamówień', series: []};
const TO_LOGIN: PageLoad[] = [{method: 'replace', url: '/login'}];

function restaurantList(backend: FakeBackend): void {
  backend.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
}

function statisticsPage(backend: FakeBackend): void {
  restaurantList(backend);
  backend.on('POST', STATISTICS).reply(200, CHART);
}

describe('Worker page access', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('reloads the login page instead of a worker page for someone not logged in', async () => {
    const {backend, navigation} = await renderApp('/admin/orders');

    expect(navigation.pageLoads).toEqual(TO_LOGIN);
    expect(backend.requests('POST', '/order/list')).toEqual([]);
  });

  it('opens an admin-only page for an admin', async () => {
    const {backend, navigation} = await renderApp('/admin/restaurant', {
      session: aSession({role: 'admin'}),
      replies: replies => {
        restaurantList(replies);
        replies.on('GET', '/restaurant/details/1').reply(200, aRestaurantDetails());
      },
    });

    expect(navigation.pageLoads).toEqual([]);
    expect(backend.requests('GET', '/restaurant/details/1').length).toBe(1);
  });

  it('opens a manager\'s page for a manager', async () => {
    const {backend, navigation} = await renderApp('/admin/statistics', {session: aSession({role: 'manager'}), replies: statisticsPage});

    expect(navigation.pageLoads).toEqual([]);
    expect(backend.requests('POST', STATISTICS).length).toBe(1);
  });

  it('reloads the login page instead of an admin-only page for a manager', async () => {
    const {navigation} = await renderApp('/admin/news', {session: aSession({role: 'manager'})});

    expect(navigation.pageLoads).toEqual(TO_LOGIN);
  });

  it('opens the orders for a waiter', async () => {
    const {backend, navigation} = await renderApp('/admin/orders', {
      session: aSession({role: 'waiter'}),
      replies: replies => {
        restaurantList(replies);
        replies.on('POST', '/order/list').reply(200, {totalElements: 0, orders: []});
      },
    });

    expect(navigation.pageLoads).toEqual([]);
    expect(backend.requests('POST', '/order/list').length).toBe(1);
  });

  it('reloads the login page instead of a manager\'s page for a waiter', async () => {
    const {navigation} = await renderApp('/admin/employees', {session: aSession({role: 'waiter'})});

    expect(navigation.pageLoads).toEqual(TO_LOGIN);
  });

  it('sends the session\'s access token as a bearer token with a worker page\'s requests', async () => {
    const {backend} = await renderApp('/admin/statistics', {session: aSession({role: 'manager'}), replies: statisticsPage});

    expect(backend.requests('POST', STATISTICS).map(request => request.headers['Authorization'])).toEqual(['Bearer access-token']);
  });
});

describe('Login page access', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('opens the dashboard instead of the login page for someone already logged in', async () => {
    const {navigation} = await renderApp('/login', {session: aSession()});

    expect(navigation.pageLoads).toEqual([{method: 'replace', url: '/admin'}]);
  });

  // BUG? The login page also needs a restaurant chosen on the public site, so an employee in a fresh tab gets the restaurant choice.
  it('shows the restaurant choice instead of the login form when no restaurant was chosen', async () => {
    await renderApp('/login', {restaurantId: null, replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo(), aRestaurantShortInfo({restaurantId: 2, city: 'Gdańsk'})]);
    }});

    expect(screen.queryByRole('button', {name: 'Zaloguj się'})).toBeNull();
    expect(screen.queryByRole('button', {name: 'Kraków'})).not.toBeNull();
  });
});
