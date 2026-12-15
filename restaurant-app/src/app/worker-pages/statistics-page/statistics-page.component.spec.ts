import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

const STATISTICS = '/order/statistic/';
const CHART = {
  Xlabel: 'Typ zamówienia',
  Ylabel: 'Liczba zamówień',
  name: 'Liczba zamówień online w stosunku do liczby zamówień na miejscu',
  series: [{name: 'Online', value: 12}, {name: 'W restauracji', value: 30}],
};

async function openStatisticsPage(): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/statistics', {
    session: aSession({role: 'manager', restaurantId: '1'}),
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('POST', STATISTICS).reply(200, CHART);
    },
  });
  return backend;
}

async function choosePeriod(user: User, period: string): Promise<void> {
  const list = screen.getByRole('combobox', {name: 'Okres:'});
  await user.selectOptions(list, within(list).getByRole('option', {name: period}));
}

describe('Statistics page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('names the day field and its calendar button', async () => {
    await openStatisticsPage();

    expect(screen.queryByRole('textbox', {name: 'Dzień'})).not.toBeNull();
    expect(screen.queryByRole('button', {name: 'Wybierz dzień'})).not.toBeNull();
  });

  it('names the month and year lists', async () => {
    const user = userEvent.setup();
    await openStatisticsPage();

    await choosePeriod(user, 'Miesiąc');
    const month = screen.queryByRole('combobox', {name: 'Miesiąc'});
    await choosePeriod(user, 'Rok');
    const year = screen.queryByRole('combobox', {name: 'Rok'});

    expect([month, year]).not.toContain(null);
  });
});
