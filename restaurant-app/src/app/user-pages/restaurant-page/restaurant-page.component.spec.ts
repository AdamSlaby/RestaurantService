import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aRestaurantInfo } from '../../../testing/builders/restaurant-info';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { FakeBackend } from '../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { contentsOf } from '../../../testing/storage';

const RESTAURANTS = '/restaurant/';
const MAIN_PAGE_HEADING = 'Witaj w naszej kuchni';

function twoRestaurants(backend: FakeBackend): void {
	backend
		.on('GET', RESTAURANTS)
		.reply(200, [
			aRestaurantShortInfo({ restaurantId: 1, city: 'Kraków' }),
			aRestaurantShortInfo({ restaurantId: 2, city: 'Gdańsk' }),
		]);
}

function oneRestaurant(backend: FakeBackend): void {
	backend.on('GET', RESTAURANTS).reply(200, [aRestaurantShortInfo({ restaurantId: 7, city: 'Poznań' })]);
	mainPageOf(7)(backend);
}

/** The replies the main page and its footer need once restaurant `restaurantId` is picked. */
function mainPageOf(restaurantId: number): (backend: FakeBackend) => void {
	return (backend) => {
		backend.on('GET', '/menu/meal/best').reply(200, []);
		backend.on('GET', `/restaurant/info/${restaurantId}`).reply(200, aRestaurantInfo());
	};
}

describe('Restaurant selection page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('offers every restaurant from the backend by its city', async () => {
		await renderApp('/', { restaurantId: null, replies: twoRestaurants });

		const choices = screen.getAllByRole('button').map((button) => button.textContent?.trim());

		expect(choices).toEqual(['Kraków', 'Gdańsk']);
	});

	it('remembers the picked restaurant for the visit', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/', { restaurantId: null, replies: twoRestaurants });

		mainPageOf(2)(backend);

		await user.click(screen.getByRole('button', { name: 'Gdańsk' }));
		await backend.settled();

		expect(contentsOf(sessionStorage)).toEqual({ restaurantId: '2' });
	});

	it('opens the main page when a restaurant is picked', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/', { restaurantId: null, replies: twoRestaurants });

		mainPageOf(2)(backend);

		await user.click(screen.getByRole('button', { name: 'Gdańsk' }));
		await backend.settled();

		expect(screen.queryByRole('heading', { name: MAIN_PAGE_HEADING })).toBeInTheDocument();
	});

	// focus() rather than user.tab(): in Karma, Tab starts in the test reporter's links.
	it('lets a keyboard user pick a restaurant with Enter', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/', { restaurantId: null, replies: twoRestaurants });

		mainPageOf(2)(backend);

		screen.getByRole('button', { name: 'Gdańsk' }).focus();
		await user.keyboard('{Enter}');
		await backend.settled();

		expect(contentsOf(sessionStorage)).toEqual({ restaurantId: '2' });
	});

	it('picks the only restaurant by itself and remembers it for the visit', async () => {
		await renderApp('/', { restaurantId: null, replies: oneRestaurant });

		expect(contentsOf(sessionStorage)).toEqual({ restaurantId: '7' });
	});

	it('opens the main page by itself when the backend has only one restaurant', async () => {
		await renderApp('/', { restaurantId: null, replies: oneRestaurant });

		expect(await screen.findByRole('heading', { name: MAIN_PAGE_HEADING })).toBeInTheDocument();
	});

	it('opens the restaurant selection instead of a public page when no restaurant was picked', async () => {
		await renderApp('/main-site', { restaurantId: null, replies: twoRestaurants });

		expect(screen.queryByRole('heading', { name: 'Wybierz lokal w Polsce' })).toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: MAIN_PAGE_HEADING })).not.toBeInTheDocument();
	});

	it('tells the visitor when the restaurants cannot be loaded', async () => {
		await renderApp('/', {
			restaurantId: null,
			replies: (backend) => backend.on('GET', RESTAURANTS).reply(500, null),
		});

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się wczytać danych. Spróbuj ponownie później.');
	});

	it('removes the message when the visitor closes it', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/', {
			restaurantId: null,
			replies: (replies) => replies.on('GET', RESTAURANTS).reply(500, null),
		});

		await user.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Zamknij' }));
		await backend.settled();

		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});

	it('keeps the message on the screen for several seconds', async () => {
		const { backend } = await renderApp('/', {
			restaurantId: null,
			replies: (replies) => replies.on('GET', RESTAURANTS).reply(500, null),
		});

		await vi.advanceTimersByTimeAsync(7_000);
		await backend.settled();

		expect(screen.queryByRole('alert')).toBeInTheDocument();
	});

	it('hides the message by itself after 8 seconds', async () => {
		const { backend } = await renderApp('/', {
			restaurantId: null,
			replies: (replies) => replies.on('GET', RESTAURANTS).reply(500, null),
		});

		await vi.advanceTimersByTimeAsync(9_000);
		await backend.settled();

		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});
});
