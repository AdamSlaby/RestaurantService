import { aRestaurantShortInfo } from './builders/restaurant-short-info';
import { FakeBackend } from './fake-backend';

/**
 * Answers everything a worker page sends while it opens on the dashboard: the restaurant
 * list of the navigation and the dashboard's own figures, chart and active orders.
 * `restaurantId` is what the employee's session holds (`'null'` for an admin seeing all, who is asked without `rId`).
 */
export function answerDashboard(backend: FakeBackend, restaurantId: string): void {
	const query = restaurantId === 'null' ? '' : `?rId=${restaurantId}`;

	backend
		.on('GET', '/restaurant/')
		.reply(200, [
			aRestaurantShortInfo({ restaurantId: 1, city: 'Kraków', street: 'Floriańska' }),
			aRestaurantShortInfo({ restaurantId: 2, city: 'Gdańsk', street: 'Długa' }),
		]);
	backend.on('GET', `/order/statistic/hours${query}`).reply(200, {
		Xlabel: 'statistics.chart.axis.hour',
		Ylabel: 'statistics.chart.axis.orders',
		name: 'statistics.chart.title.ordersByHour',
		series: [],
	});
	backend.on('GET', `/order/active${query}`).reply(200, []);
	backend.on('GET', `/order/statistic/income${query}`).reply(200, 0);
	backend.on('GET', `/order/statistic/orders${query}`).reply(200, 0);
	backend.on('GET', `/order/statistic/meals${query}`).reply(200, 0);
	backend.on('GET', `/order/statistic/active${query}`).reply(200, 0);
}
