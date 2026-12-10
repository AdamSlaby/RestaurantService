import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aDishOrderView} from '../../../../testing/builders/dish-order-view';
import {aRestaurantShortInfo} from '../../../../testing/builders/restaurant-short-info';
import {FakeBackend} from '../../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';
import {DishOrderView} from '../../../model/dish/dish-order-view';

const DISHES = '/menu/dishes/list';
const VALIDATE_ORDER = '/menu/meal/valid/1';

type User = ReturnType<typeof userEvent.setup>;

const ZUREK = aDishOrderView({id: 1, name: 'Żurek', type: 'Zupy', price: 18.5});
const ROSOL = aDishOrderView({id: 2, name: 'Rosół', type: 'Zupy', price: 15});
const DORSZ = aDishOrderView({id: 3, name: 'Dorsz', type: 'Ryby', price: 32});
const ALL_DISHES = [ZUREK.name, ROSOL.name, DORSZ.name];

function dishesToOrder(...dishes: DishOrderView[]): (backend: FakeBackend) => void {
  return backend => backend.on('GET', DISHES).reply(200, dishes);
}

async function openOrderPage(windowWidth?: number): Promise<FakeBackend> {
  const {backend} = await renderApp('/order', {windowWidth, replies: dishesToOrder(ZUREK, ROSOL, DORSZ)});
  backend.on('POST', VALIDATE_ORDER).reply(200, null);
  return backend;
}

/** Dish names shown in the dish list (each dish's name is a heading there). */
function listedDishes(): string[] {
  return ALL_DISHES.filter(name => screen.queryByRole('heading', {name, level: 5}) !== null);
}

async function orderDish(user: User, backend: FakeBackend, name: string): Promise<void> {
  await user.click(screen.getByRole('button', {name: `Zamów: ${name}`}));
  await backend.settled();
}

/** Karma's window is narrower than 1200 px, so the basket opens in a dialog. */
async function openBasket(user: User): Promise<ReturnType<typeof within>> {
  await user.click(screen.getByRole('button', {name: 'Koszyk'}));
  return within(screen.getByRole('dialog'));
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

  it('shows the soups when the page opens', async () => {
    await openOrderPage();

    expect(listedDishes()).toEqual(['Żurek', 'Rosół']);
  });

  it('shows the dishes of the category whose tab is chosen', async () => {
    const user = userEvent.setup();
    await openOrderPage();

    await user.click(screen.getByRole('tab', {name: 'Ryby'}));

    expect(listedDishes()).toEqual(['Dorsz']);
  });

  it('finds dishes of every category by three or more letters of their name', async () => {
    const user = userEvent.setup();
    await openOrderPage();

    await user.click(screen.getByRole('button', {name: 'Szukaj'}));
    await user.type(screen.getByRole('textbox', {name: 'Szukaj'}), 'DOR');

    expect(listedDishes()).toEqual(['Dorsz']);
  });

  it('keeps the soups listed while the search phrase is shorter than three letters', async () => {
    const user = userEvent.setup();
    await openOrderPage();

    await user.click(screen.getByRole('button', {name: 'Szukaj'}));
    await user.type(screen.getByRole('textbox', {name: 'Szukaj'}), 'do');

    expect(listedDishes()).toEqual(['Żurek', 'Rosół']);
  });

  it('raises the price shown for a dish with each portion added', async () => {
    const user = userEvent.setup();
    await openOrderPage();

    await user.click(screen.getByRole('button', {name: 'Zwiększ ilość: Żurek'}));

    expect(screen.queryByText('37,00 zł')).not.toBeNull();
  });

  it('lowers the price shown for a dish when a portion is taken away', async () => {
    const user = userEvent.setup();
    await openOrderPage();

    await user.click(screen.getByRole('button', {name: 'Zwiększ ilość: Żurek'}));
    await user.click(screen.getByRole('button', {name: 'Zwiększ ilość: Żurek'}));
    await user.click(screen.getByRole('button', {name: 'Zmniejsz ilość: Żurek'}));

    expect(screen.queryByText('37,00 zł')).not.toBeNull();
  });

  it('does not let the number of portions go below one', async () => {
    await openOrderPage();

    expect(screen.getByRole('button', {name: 'Zmniejsz ilość: Żurek'}).hasAttribute('disabled')).toBe(true);
  });

  it('asks the backend whether the dish can be ordered, with the number of portions and the price of one', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();

    await user.click(screen.getByRole('button', {name: 'Zwiększ ilość: Żurek'}));
    await orderDish(user, backend, 'Żurek');

    const bodies = backend.requests('POST', VALIDATE_ORDER).map(request => request.body);
    expect(bodies).toEqual([{dishId: 1, name: 'Żurek', amount: 2, price: 18.5}]);
  });

  it('puts the dish into the basket with its portions and price once the backend accepts it', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();

    await user.click(screen.getByRole('button', {name: 'Zwiększ ilość: Żurek'}));
    await orderDish(user, backend, 'Żurek');
    const basket = await openBasket(user);

    expect(basket.queryByText('2x')).not.toBeNull();
    expect(basket.queryByText('Żurek')).not.toBeNull();
    expect(basket.queryByText('37,00 zł')).not.toBeNull();
  });

  it('shows why the backend refuses the dish and leaves the basket empty', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();
    backend.on('POST', VALIDATE_ORDER).reply(400, {message: 'Brak składników do przygotowania dania'});

    await orderDish(user, backend, 'Żurek');
    const basket = await openBasket(user);

    expect(screen.queryByText('Brak składników do przygotowania dania')).not.toBeNull();
    expect(basket.queryByText('Koszyk jest pusty')).not.toBeNull();
  });

  it('adds up the portions when the same dish is ordered again', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();

    await orderDish(user, backend, 'Żurek');
    await orderDish(user, backend, 'Żurek');
    const basket = await openBasket(user);

    expect(basket.queryByText('2x')).not.toBeNull();
  });

  it('adds the delivery fee to the total of the basket', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();

    await orderDish(user, backend, 'Żurek');
    await orderDish(user, backend, 'Rosół');
    const basket = await openBasket(user);

    expect(basket.queryByText('5,00 zł')).not.toBeNull();
    expect(basket.queryByText('38,50 zł')).not.toBeNull();
  });

  it('tells how much is missing to the minimum order and keeps checkout disabled below it', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();

    await orderDish(user, backend, 'Rosół');
    const basket = await openBasket(user);

    expect(basket.queryByText('Minimalna wartość zamówienia z dostawą wynosi 30 zł (brakuje 10,00 zł). Dodaj dania do koszyka.')).not.toBeNull();
    expect(basket.getByRole('button', {name: 'Przejdź do kasy'}).hasAttribute('disabled')).toBe(true);
  });

  it('opens the order form from the basket once the minimum order is reached', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage(1201);
    backend.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo());
    await orderDish(user, backend, 'Żurek');
    await orderDish(user, backend, 'Rosół');

    await user.click(screen.getByRole('button', {name: 'Przejdź do kasy'}));
    await backend.settled();

    expect(screen.queryByRole('heading', {name: 'Formularz zamówienia'})).not.toBeNull();
  });

  // BUG? Nothing closes the basket dialog when checkout is chosen in it, so on a narrow
  // screen the order form opens behind the dialog, which the customer has to close.
  it('keeps the basket dialog open over the order form after checkout from the dialog', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();
    backend.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo());
    await orderDish(user, backend, 'Żurek');
    await orderDish(user, backend, 'Rosół');
    const basket = await openBasket(user);

    await user.click(basket.getByRole('button', {name: 'Przejdź do kasy'}));
    await backend.settled();

    expect(screen.queryByRole('heading', {name: 'Formularz zamówienia', hidden: true})).not.toBeNull();
    expect(screen.queryByRole('dialog')).not.toBeNull();
  });

  it('adds a portion from the basket', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();
    await orderDish(user, backend, 'Żurek');
    const basket = await openBasket(user);

    await user.click(basket.getByRole('button', {name: 'Zwiększ ilość w koszyku: Żurek'}));

    expect(basket.queryByText('2x')).not.toBeNull();
    expect(basket.queryByText('37,00 zł')).not.toBeNull();
  });

  it('takes a portion away from the basket', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();
    await user.click(screen.getByRole('button', {name: 'Zwiększ ilość: Żurek'}));
    await orderDish(user, backend, 'Żurek');
    const basket = await openBasket(user);

    await user.click(basket.getByRole('button', {name: 'Zmniejsz ilość w koszyku: Żurek'}));

    expect(basket.queryByText('1x')).not.toBeNull();
    expect(basket.queryByText('18,50 zł')).not.toBeNull();
  });

  it('removes the dish from the basket when its last portion is taken away', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();
    await orderDish(user, backend, 'Żurek');
    const basket = await openBasket(user);

    await user.click(basket.getByRole('button', {name: 'Zmniejsz ilość w koszyku: Żurek'}));

    expect(basket.queryByText('Koszyk jest pusty')).not.toBeNull();
    expect(basket.queryByText('Żurek')).toBeNull();
  });

  it('shows the basket beside the dishes in a window wider than 1200 px', async () => {
    await openOrderPage(1201);

    expect(screen.queryByRole('heading', {name: 'Zamówienie', level: 4})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Koszyk'})).toBeNull();
  });

  // BUG? The side panel needs a window wider than 1200 px and the "Koszyk" button a
  // narrower one, so a window of exactly 1200 px has no basket at all.
  it('shows no basket at all in a window exactly 1200 px wide', async () => {
    await openOrderPage(1200);

    expect(listedDishes()).toEqual(['Żurek', 'Rosół']);
    expect(screen.queryByRole('heading', {name: 'Zamówienie', level: 4})).toBeNull();
    expect(screen.queryByRole('button', {name: 'Koszyk'})).toBeNull();
  });

  // BUG? The search results' list has no handler for its addOrder output, so the dish
  // is checked with the backend but never reaches the basket.
  it('leaves the basket empty when a dish is ordered from the search results', async () => {
    const user = userEvent.setup();
    const backend = await openOrderPage();
    await user.click(screen.getByRole('button', {name: 'Szukaj'}));
    await user.type(screen.getByRole('textbox', {name: 'Szukaj'}), 'żur');

    await orderDish(user, backend, 'Żurek');
    const basket = await openBasket(user);

    expect(backend.requests('POST', VALIDATE_ORDER).length).toBe(1);
    expect(basket.queryByText('Koszyk jest pusty')).not.toBeNull();
  });
});
