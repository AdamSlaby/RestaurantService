import {screen} from '@testing-library/angular';

import {aDishOrderView} from '../../../../testing/builders/dish-order-view';
import {FakeBackend} from '../../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';
import {DishOrderView} from '../../../model/dish/dish-order-view';

const DISHES = '/menu/dishes/list';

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
});
