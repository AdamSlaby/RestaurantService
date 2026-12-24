import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aDish } from '../../../testing/builders/dish';
import { aNewsInfo } from '../../../testing/builders/news-info';
import { FakeBackend } from '../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { asInstance } from '../../../testing/typed';
import { Dish } from '../../model/dish/dish';

const BEST_DISHES = '/menu/meal/best';

async function openMainPage(...bestDishes: Dish[]): Promise<FakeBackend> {
	const { backend } = await renderApp('/main-site', {
		replies: (replies) => replies.on('GET', BEST_DISHES).reply(200, bestDishes),
	});

	return backend;
}

describe('Main page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('has the welcome title as its only main heading', async () => {
		await openMainPage();

		const mainHeadings = screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent?.trim());

		expect(mainHeadings).toEqual(['Witaj w naszej kuchni']);
	});

	it('shows the best dishes the backend sends', async () => {
		await openMainPage(aDish({ id: 1, name: 'Żurek' }), aDish({ id: 2, name: 'Sernik' }));

		const listed = ['Żurek', 'Sernik'].filter((name) => screen.queryByText(name) !== null);

		expect(listed).toEqual(['Żurek', 'Sernik']);
	});

	it('does not mark the best dishes as recommended', async () => {
		await openMainPage(aDish({ id: 1, name: 'Żurek', best: true }));

		const entry = asInstance(
			screen.getAllByRole('listitem').find((item) => within(item).queryByText('Żurek') !== null),
			HTMLElement,
		);

		expect(within(entry).queryByText('polecane')).not.toBeInTheDocument();
	});

	it('links to the menu, the reservation and the online order', async () => {
		await openMainPage();

		const targets = ['Zobacz menu', 'Zarezerwuj stolik', 'Zamów online'].map((name) =>
			screen.getByRole('link', { name }).getAttribute('href'),
		);

		expect(targets).toEqual(['/menu#soup', '/reservation', '/order']);
	});

	it('opens the news from the see-more link', async () => {
		const user = userEvent.setup();
		const backend = await openMainPage();

		backend
			.on('GET', '/news/list/info?pageNr=0')
			.reply(200, { news: [aNewsInfo({ title: 'Nowe menu zimowe' })], last: true });

		await user.click(screen.getByRole('link', { name: 'Zobacz więcej' }));
		await backend.settled();

		expect(screen.queryByRole('link', { name: 'Czytaj więcej: Nowe menu zimowe' })).toBeInTheDocument();
	});

	it('leaves the decorative pictures out of what screen readers announce', async () => {
		await openMainPage();

		expect(screen.queryByRole('heading', { name: 'Restaurant' })).toBeInTheDocument();
		expect(screen.queryByRole('img', { name: 'food picture' })).not.toBeInTheDocument();
		expect(screen.queryByRole('img', { name: 'Best Dishes image' })).not.toBeInTheDocument();
	});
});
