import {screen} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aDishOrderView} from '../../../../testing/builders/dish-order-view';
import {FakeBackend} from '../../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';
import {DishOrderView} from '../../../model/dish/dish-order-view';

const DISHES = '/menu/dishes/list';
const VALIDATE_ORDER = '/menu/meal/valid/1';

function dishesToOrder(...dishes: DishOrderView[]): (backend: FakeBackend) => void {
  return backend => backend.on('GET', DISHES).reply(200, dishes);
}

describe('Order page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names the quantity and order buttons of each dish after the dish', async () => {
    await renderApp('/order', {replies: dishesToOrder(
      aDishOrderView({id: 1, name: 'Żurek', type: 'Zupy'}),
      aDishOrderView({id: 2, name: 'Rosół', type: 'Zupy'}),
    )});

    const expected = [
      'Zmniejsz ilość: Żurek', 'Zwiększ ilość: Żurek', 'Zamów: Żurek',
      'Zmniejsz ilość: Rosół', 'Zwiększ ilość: Rosół', 'Zamów: Rosół',
    ];
    expect(expected.filter(name => screen.queryByRole('button', {name}) !== null)).toEqual(expected);
  });

  it('names the basket quantity buttons after the dish', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/order', {replies: dishesToOrder(aDishOrderView({id: 1, name: 'Żurek', type: 'Zupy'}))});
    backend.on('POST', VALIDATE_ORDER).reply(200, null);

    await user.click(screen.getByRole('button', {name: 'Zamów: Żurek'}));
    await backend.settled();
    await user.click(screen.getByRole('button', {name: 'Koszyk'}));

    const expected = ['Zmniejsz ilość w koszyku: Żurek', 'Zwiększ ilość w koszyku: Żurek'];
    expect(expected.filter(name => screen.queryByRole('button', {name}) !== null)).toEqual(expected);
  });

  it('opens the dish search with the search button', async () => {
    const user = userEvent.setup();
    await renderApp('/order', {replies: dishesToOrder(aDishOrderView({type: 'Zupy'}))});

    await user.click(screen.getByRole('button', {name: 'Szukaj'}));

    expect(screen.queryByRole('textbox', {name: 'Szukaj'})).not.toBeNull();
  });

  it('closes the dish search with the close button', async () => {
    const user = userEvent.setup();
    await renderApp('/order', {replies: dishesToOrder(aDishOrderView({type: 'Zupy'}))});

    await user.click(screen.getByRole('button', {name: 'Szukaj'}));
    await user.click(screen.getByRole('button', {name: 'Zamknij wyszukiwanie'}));

    expect(screen.queryByRole('tab', {name: 'Zupy'})).not.toBeNull();
    expect(screen.queryByRole('textbox', {name: 'Szukaj'})).toBeNull();
  });
});
