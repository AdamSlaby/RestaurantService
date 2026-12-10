import {screen} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aRestaurantInfo} from '../../../testing/builders/restaurant-info';
import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';
import {contentsOf} from '../../../testing/storage';

const RESTAURANTS = '/restaurant/';
const MAIN_PAGE_HEADING = 'Witaj w naszej kuchni';

function twoRestaurants(backend: FakeBackend): void {
  backend.on('GET', RESTAURANTS).reply(200, [
    aRestaurantShortInfo({restaurantId: 1, city: 'Kraków'}),
    aRestaurantShortInfo({restaurantId: 2, city: 'Gdańsk'}),
  ]);
}

function oneRestaurant(backend: FakeBackend): void {
  backend.on('GET', RESTAURANTS).reply(200, [aRestaurantShortInfo({restaurantId: 7, city: 'Poznań'})]);
  mainPageOf(7)(backend);
}

/** The replies the main page and its footer need once restaurant `restaurantId` is picked. */
function mainPageOf(restaurantId: number): (backend: FakeBackend) => void {
  return backend => {
    backend.on('GET', '/menu/meal/best').reply(200, []);
    backend.on('GET', `/restaurant/info/${restaurantId}`).reply(200, aRestaurantInfo());
  };
}

describe('Restaurant selection page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('offers every restaurant from the backend by its city', async () => {
    await renderApp('/', {restaurantId: null, replies: twoRestaurants});

    expect(screen.queryByText('Kraków')).not.toBeNull();
    expect(screen.queryByText('Gdańsk')).not.toBeNull();
  });

  it('remembers the picked restaurant for the visit', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/', {restaurantId: null, replies: twoRestaurants});
    mainPageOf(2)(backend);

    await user.click(screen.getByText('Gdańsk'));
    await backend.settled();

    expect(contentsOf(sessionStorage)).toEqual({restaurantId: '2'});
  });

  it('opens the main page when a restaurant is picked', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/', {restaurantId: null, replies: twoRestaurants});
    mainPageOf(2)(backend);

    await user.click(screen.getByText('Gdańsk'));
    await backend.settled();

    expect(screen.queryByRole('heading', {name: MAIN_PAGE_HEADING})).not.toBeNull();
  });

  it('picks the only restaurant by itself and remembers it for the visit', async () => {
    await renderApp('/', {restaurantId: null, replies: oneRestaurant});

    expect(contentsOf(sessionStorage)).toEqual({restaurantId: '7'});
  });

  it('opens the main page by itself when the backend has only one restaurant', async () => {
    await renderApp('/', {restaurantId: null, replies: oneRestaurant});

    expect(screen.queryByRole('heading', {name: MAIN_PAGE_HEADING})).not.toBeNull();
  });

  it('opens the restaurant selection instead of a public page when no restaurant was picked', async () => {
    await renderApp('/main-site', {restaurantId: null, replies: twoRestaurants});

    expect(screen.queryByRole('heading', {name: 'Wybierz lokal w Polsce'})).not.toBeNull();
    expect(screen.queryByRole('heading', {name: MAIN_PAGE_HEADING})).toBeNull();
  });
});
