import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {anOnlineOrderInfo, anOrderShortInfo, aRestaurantOrderInfo} from '../../../testing/builders/order';
import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

const ORDER_LIST = '/order/list';
const ONLINE_ORDER = anOrderShortInfo({id: 1, type: 'Online'});
const RESTAURANT_ORDER = anOrderShortInfo({id: 2, type: 'Restaurant', price: 24, orderDate: '2026-12-14T18:00:00'});

async function openOrdersPage(): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/orders', {
    session: aSession({role: 'manager', restaurantId: '1'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('POST', ORDER_LIST).reply(200, {totalElements: 2, orders: [ONLINE_ORDER, RESTAURANT_ORDER]});
    },
  });
  backend.on('GET', '/menu/meal/all').reply(200, [{id: 1, name: 'Żurek', price: 18.5}, {id: 2, name: 'Pierogi ruskie', price: 24}]);
  backend.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo());
  backend.on('GET', '/restaurant/tables/1').reply(200, [1, 2, 3, 4]);
  backend.on('GET', '/order/info/1?type=Online').reply(200, anOnlineOrderInfo());
  backend.on('GET', '/order/info/2?type=Restaurant').reply(200, aRestaurantOrderInfo());
  return backend;
}

async function openOrder(user: User, backend: FakeBackend, id: number): Promise<void> {
  await user.click(screen.getByRole('button', {name: `Zobacz detale zamówienia ${id}`}));
  await backend.settled();
}

async function openNewRestaurantOrder(user: User, backend: FakeBackend): Promise<void> {
  await user.click(screen.getByRole('button', {name: 'Dodaj nowe zamówienie na miejscu'}));
  await backend.settled();
}

function chosenTable(): string | undefined {
  return (screen.getByRole('combobox', {name: 'Numer stolika:'}) as HTMLSelectElement).selectedOptions[0]?.textContent?.trim();
}

describe('Worker orders page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names each order\'s actions after the order', async () => {
    await openOrdersPage();

    expect(screen.queryByRole('button', {name: 'Zobacz detale zamówienia 1'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Edytuj zamówienie 1'})).not.toBeNull();
  });

  it('names the order type and completion filters', async () => {
    await openOrdersPage();

    expect(screen.queryByRole('combobox', {name: 'Typ zamówienia'})).not.toBeNull();
    expect(screen.queryByRole('combobox', {name: 'Stan realizacji'})).not.toBeNull();
  });

  it('names the order-date filter\'s calendar button', async () => {
    await openOrdersPage();

    expect(screen.queryByRole('button', {name: 'Wybierz datę złożenia zamówienia'})).not.toBeNull();
  });

  it('names the button that closes the order details', async () => {
    const user = userEvent.setup();
    const backend = await openOrdersPage();

    await openOrder(user, backend, 1);

    expect(screen.queryByRole('button', {name: 'Zamknij detale zamówienia'})).not.toBeNull();
  });

  it('names an online order\'s city list by its label', async () => {
    const user = userEvent.setup();
    const backend = await openOrdersPage();

    await openOrder(user, backend, 1);

    expect(screen.queryByRole('combobox', {name: 'Miasto:'})).not.toBeNull();
  });

  it('names a restaurant order\'s table list by its label', async () => {
    const user = userEvent.setup();
    const backend = await openOrdersPage();

    await openOrder(user, backend, 2);

    expect(screen.queryByRole('combobox', {name: 'Numer stolika:'})).not.toBeNull();
  });

  it('names a new order\'s dish remove button after the dish', async () => {
    const user = userEvent.setup();
    const backend = await openOrdersPage();
    backend.on('POST', '/menu/meal/valid/1').reply(200, null);
    await openNewRestaurantOrder(user, backend);

    await user.type(screen.getByPlaceholderText('Wpisz nazwę posiłku'), '1');
    await user.type(screen.getByPlaceholderText('Wpisz ilość'), '2');
    await user.click(screen.getByRole('button', {name: 'Dodaj'}));
    await backend.settled();

    expect(screen.queryByRole('button', {name: 'Usuń: Żurek'})).not.toBeNull();
  });

  it('empties the new-order form at once when a new order is started after viewing one', async () => {
    const user = userEvent.setup();
    const backend = await openOrdersPage();
    await openOrder(user, backend, 2);

    await user.click(screen.getByRole('button', {name: 'Dodaj nowe zamówienie na miejscu'}));

    expect(chosenTable()).toBe('Wybierz numer stolika');
    expect(within(screen.getAllByRole('table')[1]).queryByText('Pierogi ruskie')).toBeNull();
  });
});
