import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {aSupply} from '../../../testing/builders/supply';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

const SUPPLIES = '/supply/list/1';

async function openSupplyPage(): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/supply', {
    session: aSession({role: 'manager', restaurantId: '1'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('GET', SUPPLIES).reply(200, [
        aSupply({ingredientId: 1, quantity: 12.5, unitId: 1}),
        aSupply({ingredientId: 2, quantity: 40, unitId: 2}),
      ]);
      replies.on('GET', '/menu/ingredient/map').reply(200, {1: 'Mąka', 2: 'Ziemniaki'});
      replies.on('GET', '/supply/unit/').reply(200, [{id: 1, name: 'kg'}, {id: 2, name: 'szt'}]);
    },
  });
  return backend;
}

describe('Supply page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names each ingredient\'s save button after the ingredient', async () => {
    await openSupplyPage();

    expect(screen.queryByRole('button', {name: 'Zapisz: Mąka'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Zapisz: Ziemniaki'})).not.toBeNull();
  });

  it('names each ingredient\'s quantity field and unit list after the ingredient', async () => {
    await openSupplyPage();

    expect(screen.queryByRole('spinbutton', {name: 'Ilość: Mąka'})).not.toBeNull();
    expect(screen.queryByRole('combobox', {name: 'Jednostka miary: Mąka'})).not.toBeNull();
  });

  it('names the new ingredient dialog\'s unit list', async () => {
    const user = userEvent.setup();
    await openSupplyPage();

    await user.click(screen.getByRole('button', {name: 'Dodaj nowy składnik'}));

    expect(within(screen.getByRole('dialog')).queryByRole('combobox', {name: 'Jednostka miary'})).not.toBeNull();
  });
});
