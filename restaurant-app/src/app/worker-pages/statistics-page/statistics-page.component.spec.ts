import {screen, within} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aRestaurantShortInfo} from '../../../testing/builders/restaurant-short-info';
import {aSession, StoredSession} from '../../../testing/builders/session';
import {FakeBackend} from '../../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

interface StatisticsRequest {
  periodType: string;
  period: unknown;
  placeId: unknown;
  chartName: string;
  orderType: string;
}

const STATISTICS = '/order/statistic/';
const MANAGER = aSession({role: 'manager', restaurantId: '1'});

const ORDERS_COMPARED = 'Liczba zamówień online w stosunku do liczby zamówień na miejscu';
const INCOME_COMPARED = 'Przychód z zamówień online w stosunku do liczby zamówień na miejscu';
const PAYMENT_METHODS = 'Liczba zamówień z użyciem różnych metod płatności';
const ORDERS_BY_HOUR = 'Liczba zamówień w zależności od godziny';
const DISHES_SOLD = 'Liczba sprzedanych poszczególnych potraw';
const DISH_INCOME = 'Zrobek ze sprzedanych poszczególnych potraw';
const COMPLETION_TIME = 'Średni czas realizacji zamówienia w zależności od ilości dań';
const ORDER_SIZES = 'Ilość zamówień pod względem potraw w zamówienia';

const CHART = {
  Xlabel: 'Typ zamówienia',
  Ylabel: 'Liczba zamówień',
  name: 'Liczba zamówień online w stosunku do liczby zamówień na miejscu',
  series: [{name: 'Online', value: 12}, {name: 'W restauracji', value: 30}],
};

async function openStatisticsPage(session: StoredSession = MANAGER): Promise<FakeBackend> {
  const {backend} = await renderApp('/admin/statistics', {
    session,
    replies: replies => {
      replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
      replies.on('POST', STATISTICS).reply(200, CHART);
    },
  });
  return backend;
}

function requests(backend: FakeBackend): StatisticsRequest[] {
  return backend.requests('POST', STATISTICS).map(request => request.body as StatisticsRequest);
}

function lastRequest(backend: FakeBackend): StatisticsRequest {
  const all = requests(backend);
  return all[all.length - 1];
}

async function choose(user: User, listName: string, option: string): Promise<void> {
  const list = screen.getByRole('combobox', {name: listName});
  await user.selectOptions(list, within(list).getByRole('option', {name: option}));
}

async function chooseChart(user: User, backend: FakeBackend, chart: string): Promise<void> {
  await choose(user, 'Wybierz wykres', chart);
  await backend.settled();
}

async function choosePeriod(user: User, period: string): Promise<void> {
  await choose(user, 'Okres:', period);
}

async function generate(user: User, backend: FakeBackend): Promise<void> {
  await user.click(screen.getByRole('button', {name: 'Generuj wykres'}));
  await backend.settled();
}

function chosenIn(name: string): string | undefined {
  return within(screen.getByRole('combobox', {name})).getByRole('option', {selected: true}).textContent?.trim();
}

/** Each chart without a known problem, the chart type its list starts on (null when it has none) and whether it offers the order type. */
const CHART_FILTERS: [string, string | null, boolean][] = [
  [ORDERS_COMPARED, 'Wykres kołowy', false],
  [INCOME_COMPARED, 'Wykres kołowy', false],
  [ORDERS_BY_HOUR, null, true],
  [DISHES_SOLD, 'Wykres kolumnowy', true],
  [COMPLETION_TIME, null, true],
  [ORDER_SIZES, 'Wykres kolumnowy', true],
];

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

  it('asks for the first chart of the restaurant\'s orders of all types by day when it opens', async () => {
    const backend = await openStatisticsPage();

    const [{period, ...request}] = requests(backend);
    expect(requests(backend).length).toBe(1);
    expect(request).toEqual({periodType: 'Dzień', placeId: '1', chartName: ORDERS_COMPARED, orderType: 'Wszystkie'});
  });

  // BUG? The day asked for is the current moment as a UTC string, which the backend reads as its UTC day: in Warsaw yesterday's until 01:00 (02:00 in summer).
  it('asks for the current moment instead of today\'s date when it opens', async () => {
    const backend = await openStatisticsPage();

    const period = String(requests(backend)[0].period);
    expect(Math.abs(Date.parse(period) - Date.now())).toBeLessThan(60_000);
  });

  it('asks for the statistics of all restaurants when an admin sees all restaurants', async () => {
    const backend = await openStatisticsPage(aSession({role: 'admin', restaurantId: 'null'}));

    expect(requests(backend).map(request => request.placeId)).toEqual([null]);
  });

  it('shows the name the backend gives the chart above it', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();
    backend.on('POST', STATISTICS).reply(200, {...CHART, name: 'Średni czas dostaw zamówień w zależności od liczby posiłków'});

    await chooseChart(user, backend, COMPLETION_TIME);

    expect(screen.queryByRole('heading', {name: 'Średni czas dostaw zamówień w zależności od liczby posiłków'})).not.toBeNull();
  });

  it('asks for a chart when it is chosen', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();

    await chooseChart(user, backend, ORDERS_BY_HOUR);

    expect(lastRequest(backend).chartName).toBe(ORDERS_BY_HOUR);
  });

  CHART_FILTERS.forEach(([chart, chartType, orderType]) => {
    it(`offers ${chartType ?? 'no chart type'} and ${orderType ? 'the' : 'no'} order type for "${chart}"`, async () => {
      const user = userEvent.setup();
      const backend = await openStatisticsPage();

      await chooseChart(user, backend, ORDERS_BY_HOUR);
      await chooseChart(user, backend, chart);

      const shownChartType = screen.queryByRole('combobox', {name: 'Typ wykresu'}) ? chosenIn('Typ wykresu') : null;
      expect([shownChartType, screen.queryByRole('combobox', {name: 'Typ zamówienia'}) !== null]).toEqual([chartType, orderType]);
    });
  });

  it('asks for the picked day as a calendar day', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();

    await user.clear(screen.getByRole('textbox', {name: 'Dzień'}));
    await user.type(screen.getByRole('textbox', {name: 'Dzień'}), '2026-12-14');
    await generate(user, backend);

    expect(lastRequest(backend)).toEqual({
      periodType: 'Dzień', period: 'Mon, 14 Dec 2026 00:00:00 GMT', placeId: '1', chartName: ORDERS_COMPARED, orderType: 'Wszystkie',
    });
  });

  it('asks for the chosen month', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();

    await choosePeriod(user, 'Miesiąc');
    await choose(user, 'Miesiąc', 'Marzec');
    await generate(user, backend);

    expect([lastRequest(backend).periodType, lastRequest(backend).period]).toEqual(['Miesiąc', 3]);
  });

  it('asks for the chosen year', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();

    await choosePeriod(user, 'Rok');
    await choose(user, 'Rok', '2025');
    await generate(user, backend);

    expect([lastRequest(backend).periodType, lastRequest(backend).period]).toEqual(['Rok', 2025]);
  });

  it('asks for the chosen order type', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();
    await chooseChart(user, backend, DISHES_SOLD);

    await choose(user, 'Typ zamówienia', 'Online');
    await generate(user, backend);

    expect([lastRequest(backend).chartName, lastRequest(backend).orderType]).toEqual([DISHES_SOLD, 'Online']);
  });

  it('shows the backend\'s message under the period', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();
    backend.on('POST', STATISTICS).reply(400, {period: 'Okres nie może być pusty'});

    await choosePeriod(user, 'Miesiąc');
    await generate(user, backend);

    expect(lastRequest(backend).period).toBeNull();
    expect(screen.queryByText('Okres nie może być pusty')).not.toBeNull();
  });

  // BUG? "Zrobek…" hides the order type, but the backend filters by it, so a type chosen on another chart still applies.
  it('applies the order type chosen on another chart to the dish income chart, which hides it', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();
    await chooseChart(user, backend, DISHES_SOLD);
    await choose(user, 'Typ zamówienia', 'Online');

    await chooseChart(user, backend, DISH_INCOME);

    expect(screen.queryByRole('combobox', {name: 'Typ zamówienia'})).toBeNull();
    expect([lastRequest(backend).chartName, lastRequest(backend).orderType]).toEqual([DISH_INCOME, 'Online']);
  });

  // BUG? The payment-methods chart offers the order type, which the backend ignores (it counts online orders only).
  it('offers the order type for the payment-methods chart', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();

    await chooseChart(user, backend, PAYMENT_METHODS);

    expect(screen.queryByRole('combobox', {name: 'Typ zamówienia'})).not.toBeNull();
  });

  // BUG? The restaurant is a free-text id, so a manager can ask for another restaurant's statistics.
  it('lets a manager ask for another restaurant\'s statistics', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();

    await user.clear(screen.getByLabelText('Identyfikator restauracji'));
    await user.type(screen.getByLabelText('Identyfikator restauracji'), '2');
    await generate(user, backend);

    expect(lastRequest(backend).placeId).toBe('2');
  });

  // BUG? A failed request leaves the chart shown before, next to the backend's message.
  it('keeps the previous chart when a request fails', async () => {
    const user = userEvent.setup();
    const backend = await openStatisticsPage();
    backend.on('POST', STATISTICS).reply(400, {period: 'Okres nie może być pusty'});

    await choosePeriod(user, 'Miesiąc');
    await generate(user, backend);

    expect(screen.queryByText('Okres nie może być pusty')).not.toBeNull();
    expect(screen.queryByRole('heading', {name: CHART.name})).not.toBeNull();
  });
});
