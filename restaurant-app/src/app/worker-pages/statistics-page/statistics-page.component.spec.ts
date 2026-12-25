import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aSession, StoredSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { switchToEnglish } from '../../../testing/switch-language';
import { fieldOf } from '../../../testing/typed';
import { ADMIN_IN_KRAKOW, chooseGdansk, TWO_RESTAURANTS } from '../../../testing/worker-restaurant';

type User = ReturnType<typeof userEvent.setup>;

interface StatisticsRequest {
	periodType: unknown;
	period: unknown;
	placeId: unknown;
	chartName: unknown;
	orderType: unknown;
}

const STATISTICS = '/order/statistic/';
const MANAGER = aSession({ role: 'manager', restaurantId: '1' });

const ORDERS_COMPARED = 'Liczba zamówień online w stosunku do liczby zamówień na miejscu';
const INCOME_COMPARED = 'Przychód z zamówień online w stosunku do liczby zamówień na miejscu';
const PAYMENT_METHODS = 'Liczba zamówień z użyciem różnych metod płatności';
const ORDERS_BY_HOUR = 'Liczba zamówień w zależności od godziny';
const DISHES_SOLD = 'Liczba sprzedanych poszczególnych potraw';
const DISH_INCOME = 'Zarobek ze sprzedanych poszczególnych potraw';
const COMPLETION_TIME = 'Średni czas realizacji zamówienia w zależności od ilości dań';
const ORDER_SIZES = 'Liczba zamówień pod względem liczby potraw w zamówieniu';
const TODAY = { year: 2026, month: 12, day: 10 };

const CHART = {
	Xlabel: 'statistics.chart.axis.orderType',
	Ylabel: 'statistics.chart.axis.orders',
	name: 'statistics.chart.title.compareOrdersAmount',
	series: [
		{ name: 'ONLINE', value: 12 },
		{ name: 'RESTAURANT', value: 30 },
	],
};

async function openStatisticsPage(session: StoredSession = MANAGER): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/statistics', {
		session,
		today: TODAY,
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('POST', STATISTICS).reply(200, CHART);
		},
	});

	return backend;
}

function requests(backend: FakeBackend): StatisticsRequest[] {
	return backend.requests('POST', STATISTICS).map((request) => ({
		periodType: fieldOf(request.body, 'periodType'),
		period: fieldOf(request.body, 'period'),
		placeId: fieldOf(request.body, 'placeId'),
		chartName: fieldOf(request.body, 'chartName'),
		orderType: fieldOf(request.body, 'orderType'),
	}));
}

function lastRequest(backend: FakeBackend): StatisticsRequest {
	const all = requests(backend);

	return all[all.length - 1];
}

async function choose(user: User, listName: string, option: string): Promise<void> {
	const list = screen.getByRole('combobox', { name: listName });

	await user.selectOptions(list, within(list).getByRole('option', { name: option }));
}

async function chooseChart(user: User, backend: FakeBackend, chart: string): Promise<void> {
	await choose(user, 'Wybierz wykres', chart);
	await backend.settled();
}

async function choosePeriod(user: User, period: string): Promise<void> {
	await choose(user, 'Okres:', period);
}

async function generate(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Generuj wykres' }));
	await backend.settled();
}

function chosenIn(name: string): string | undefined {
	return within(screen.getByRole('combobox', { name })).getByRole('option', { selected: true }).textContent?.trim();
}

/** Each chart, the chart type its list starts on (null when it has none) and whether it offers the order type. */
const CHART_FILTERS: [string, string | null, boolean][] = [
	[ORDERS_COMPARED, 'Wykres kołowy', false],
	[INCOME_COMPARED, 'Wykres kołowy', false],
	[PAYMENT_METHODS, 'Wykres kolumnowy', false],
	[ORDERS_BY_HOUR, null, true],
	[DISHES_SOLD, 'Wykres kolumnowy', true],
	[DISH_INCOME, 'Wykres kolumnowy', true],
	[COMPLETION_TIME, null, true],
	[ORDER_SIZES, 'Wykres kolumnowy', true],
];

describe('Statistics page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('names the day field and its calendar button', async () => {
		await openStatisticsPage();

		expect(screen.queryByRole('textbox', { name: 'Dzień' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Wybierz dzień' })).toBeInTheDocument();
	});

	it('names the month and year lists', async () => {
		const user = userEvent.setup();

		await openStatisticsPage();

		await choosePeriod(user, 'Miesiąc');

		const month = screen.queryByRole('combobox', { name: 'Miesiąc' });

		await choosePeriod(user, 'Rok');

		const year = screen.queryByRole('combobox', { name: 'Rok' });

		expect([month, year]).not.toContain(null);
	});

	it("asks for the first chart of the restaurant's orders of all types by day when it opens", async () => {
		const backend = await openStatisticsPage();

		const [{ period, ...request }] = requests(backend);

		expect(requests(backend).length).toBe(1);
		expect(request).toEqual({
			periodType: 'DAY',
			placeId: '1',
			chartName: 'COMPARE_ORDERS_AMOUNT',
			orderType: 'ALL',
		});
	});

	it("asks for today's date as a calendar day when it opens", async () => {
		const backend = await openStatisticsPage();

		expect(requests(backend).map((request) => request.period)).toEqual(['Thu, 10 Dec 2026 00:00:00 GMT']);
	});

	it("shows today's date in the day field when it opens, in every timezone", async () => {
		await openStatisticsPage();

		expect(screen.getByRole('textbox', { name: 'Dzień' })).toHaveValue('2026-12-10');
	});

	it('draws the first chart as a pie chart when it opens', async () => {
		await openStatisticsPage();

		expect(screen.queryByRole('figure', { name: `Wykres kołowy: ${ORDERS_COMPARED}` })).toBeInTheDocument();
	});

	it('names the compared order types in Polish', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await choose(user, 'Typ wykresu', 'Wykres kolumnowy');
		await generate(user, backend);

		const legend = within(screen.getByRole('figure')).getAllByRole('listitem');

		expect(legend.map((item) => item.textContent?.trim())).toEqual(['Online', 'W restauracji']);
	});

	it('names the payment methods in Polish', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		backend.on('POST', STATISTICS).reply(200, {
			...CHART,
			series: [
				{ name: 'CASH', value: 3 },
				{ name: 'PAYU', value: 1 },
			],
		});

		await chooseChart(user, backend, PAYMENT_METHODS);

		const legend = within(screen.getByRole('figure')).getAllByRole('listitem');

		expect(legend.map((item) => item.textContent?.trim())).toEqual(['Gotówka', 'PayU']);
	});

	it("writes the axis numbers in the app's language, also after a switch", async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		backend.on('POST', STATISTICS).reply(200, { ...CHART, series: [{ name: 'ONLINE', value: 4000 }] });
		await choose(user, 'Typ wykresu', 'Wykres kolumnowy');
		await generate(user, backend);

		const inPolish = screen.queryAllByText('4 000').length;

		await switchToEnglish(user, backend);

		expect(inPolish).toBeGreaterThan(0);
		expect(screen.queryAllByText('4,000').length).toBeGreaterThan(0);
	});

	it('draws the chart in the chosen chart type', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await choose(user, 'Typ wykresu', 'Wykres kolumnowy');
		await generate(user, backend);

		expect(screen.queryByRole('figure', { name: `Wykres kolumnowy: ${ORDERS_COMPARED}` })).toBeInTheDocument();
	});

	it('asks for the statistics of all restaurants when an admin sees all restaurants', async () => {
		const backend = await openStatisticsPage(aSession({ role: 'admin', restaurantId: 'null' }));

		expect(requests(backend).map((request) => request.placeId)).toEqual([null]);
	});

	it('shows the name the backend gives the chart above it', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		backend.on('POST', STATISTICS).reply(200, { ...CHART, name: 'statistics.chart.title.averageCompletionTime' });

		await chooseChart(user, backend, COMPLETION_TIME);

		expect(
			screen.queryByRole('heading', { name: 'Średni czas dostaw zamówień w zależności od liczby posiłków' }),
		).toBeInTheDocument();
	});

	it("shows the chart chosen last, not an earlier chart's answer that arrives after it", async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();
		const earlier = backend.on('POST', STATISTICS).replyLater(200, { ...CHART, name: 'test.earlierChart' });

		await chooseChart(user, backend, ORDERS_BY_HOUR);
		backend.on('POST', STATISTICS).reply(200, { ...CHART, name: 'test.laterChart' });
		await chooseChart(user, backend, DISHES_SOLD);
		earlier.release();
		await backend.settled();

		expect(screen.getByRole('heading', { level: 4 })).toHaveTextContent('Późniejszy wykres');
	});

	it('asks for a chart when it is chosen', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await chooseChart(user, backend, ORDERS_BY_HOUR);

		expect(lastRequest(backend).chartName).toBe('ORDERS_AMOUNT_IN_DIFFERENT_HOURS');
	});

	CHART_FILTERS.forEach(([chart, chartType, orderType]) => {
		it(`offers ${chartType ?? 'no chart type'} and ${orderType ? 'the' : 'no'} order type for "${chart}"`, async () => {
			const user = userEvent.setup();
			const backend = await openStatisticsPage();

			await chooseChart(user, backend, ORDERS_BY_HOUR);
			await chooseChart(user, backend, chart);

			const shownChartType = screen.queryByRole('combobox', { name: 'Typ wykresu' })
				? chosenIn('Typ wykresu')
				: null;

			expect([shownChartType, screen.queryByRole('combobox', { name: 'Typ zamówienia' }) !== null]).toEqual([
				chartType,
				orderType,
			]);
		});
	});

	it('asks for the picked day as a calendar day', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await user.clear(screen.getByRole('textbox', { name: 'Dzień' }));
		await user.type(screen.getByRole('textbox', { name: 'Dzień' }), '2026-12-14');
		await generate(user, backend);

		expect(lastRequest(backend)).toEqual({
			periodType: 'DAY',
			period: 'Mon, 14 Dec 2026 00:00:00 GMT',
			placeId: '1',
			chartName: 'COMPARE_ORDERS_AMOUNT',
			orderType: 'ALL',
		});
	});

	it('shows the day picked in the calendar in every timezone', async () => {
		const user = userEvent.setup();

		await openStatisticsPage();

		await user.click(screen.getByRole('button', { name: 'Wybierz dzień' }));
		await user.click(screen.getByRole('gridcell', { name: 'poniedziałek, 14 grudnia 2026' }));

		expect(screen.getByRole('textbox', { name: 'Dzień' })).toHaveValue('2026-12-14');
	});

	it('asks for the chosen month of the current year', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await choosePeriod(user, 'Miesiąc');
		await choose(user, 'Miesiąc', 'Marzec');
		await generate(user, backend);

		expect([lastRequest(backend).periodType, lastRequest(backend).period]).toEqual(['MONTH', '2026-03']);
	});

	it('asks for the chosen month of an earlier year', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await choosePeriod(user, 'Miesiąc');
		await choose(user, 'Miesiąc', 'Grudzień');
		await choose(user, 'Rok', '2025');
		await generate(user, backend);

		expect([lastRequest(backend).periodType, lastRequest(backend).period]).toEqual(['MONTH', '2025-12']);
	});

	it('asks for the chosen year', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await choosePeriod(user, 'Rok');
		await choose(user, 'Rok', '2025');
		await generate(user, backend);

		expect([lastRequest(backend).periodType, lastRequest(backend).period]).toEqual(['YEAR', 2025]);
	});

	it('asks for the chosen order type', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await chooseChart(user, backend, DISHES_SOLD);

		await choose(user, 'Typ zamówienia', 'Online');
		await generate(user, backend);

		expect([lastRequest(backend).chartName, lastRequest(backend).orderType]).toEqual([
			'SOLD_DISH_AMOUNT',
			'ONLINE',
		]);
	});

	it("shows the backend's message under the period", async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		backend.on('POST', STATISTICS).reply(400, { period: 'errors.statistics.periodRequired' });

		await choosePeriod(user, 'Miesiąc');
		await generate(user, backend);

		expect(lastRequest(backend).period).toBeNull();
		expect(screen.queryByText('Okres nie może być pusty')).toBeInTheDocument();
	});

	it('asks for all order types for a chart that hides the order type', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await chooseChart(user, backend, DISHES_SOLD);
		await choose(user, 'Typ zamówienia', 'Online');

		await chooseChart(user, backend, PAYMENT_METHODS);

		expect([lastRequest(backend).chartName, lastRequest(backend).orderType]).toEqual([
			'ORDERS_AMOUNT_USING_DIFFERENT_PAYMENT_METHODS',
			'ALL',
		]);
	});

	it('shows the chart names in Polish and sends their constant names', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await chooseChart(user, backend, DISH_INCOME);
		await chooseChart(user, backend, ORDER_SIZES);

		expect(
			requests(backend)
				.slice(1)
				.map((request) => request.chartName),
		).toEqual(['SOLD_DISH_INCOME', 'ORDERS_AMOUNT_CONSIDERING_DISHES_AMOUNT_IN_EACH']);
	});

	it('asks for the restaurant chosen in the top bar, without a restaurant field of its own', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		await generate(user, backend);

		expect(screen.queryByLabelText('Identyfikator restauracji')).not.toBeInTheDocument();
		expect(requests(backend).map((request) => request.placeId)).toEqual(['1', '1']);
	});

	it('clears the previous chart when a request fails', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		backend.on('POST', STATISTICS).reply(400, { period: 'errors.statistics.periodRequired' });

		await choosePeriod(user, 'Miesiąc');
		await generate(user, backend);

		expect(screen.queryByText('Okres nie może być pusty')).toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: CHART.name })).not.toBeInTheDocument();
		expect(screen.queryByRole('figure')).not.toBeInTheDocument();
	});

	it('shows the general message when the statistics fail on the server without an error body', async () => {
		const user = userEvent.setup();
		const backend = await openStatisticsPage();

		backend.on('POST', STATISTICS).reply(502, null);

		await choosePeriod(user, 'Miesiąc');
		await generate(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się wczytać danych. Spróbuj ponownie później.');
	});

	it('asks for the chart again for the restaurant an admin chooses', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/statistics', {
			session: ADMIN_IN_KRAKOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('POST', STATISTICS).reply(200, CHART);
			},
		});

		await chooseGdansk(user, backend);

		expect(requests(backend).map((request) => request.placeId)).toEqual(['1', '2']);
	});
});
