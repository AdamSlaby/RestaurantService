import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aDeliveryTerms } from '../../../../testing/builders/delivery-terms';
import { aDishOrderView } from '../../../../testing/builders/dish-order-view';
import { aRestaurantShortInfo } from '../../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../../testing/builders/server-error';
import { aType } from '../../../../testing/builders/type';
import { FakeBackend } from '../../../../testing/fake-backend';
import { Queries } from '../../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';
import { DishOrderView } from '../../../model/dish/dish-order-view';

const DISHES = '/menu/dishes/list';
const DELIVERY_TERMS = '/restaurant/delivery-terms/1';
const VALIDATE_ORDER = '/menu/meal/valid/1';
const SOLD_OUT = 'Danie skończyło się. Proszę wybrać inny posiłek';

type User = ReturnType<typeof userEvent.setup>;

const ZUREK = aDishOrderView({ id: 1, name: 'Żurek', typeId: 1, price: 18.5 });
const ROSOL = aDishOrderView({ id: 2, name: 'Rosół', typeId: 1, price: 15 });
const DORSZ = aDishOrderView({ id: 3, name: 'Dorsz', typeId: 3, price: 32 });
const SOUPS = aType({ id: 1, names: { PL: 'Zupy' } });
const FISH = aType({ id: 3, names: { PL: 'Ryby' } });
const WINES = aType({ id: 7, names: { PL: 'Wina' } });
const DESSERTS = aType({ id: 5, names: { PL: 'Desery' }, onMenu: false });
const ALL_DISHES = [ZUREK.name, ROSOL.name, DORSZ.name];

function dishesToOrder(...dishes: DishOrderView[]): (backend: FakeBackend) => void {
	return (backend) => {
		backend.on('GET', DISHES).reply(200, dishes);
		backend.on('GET', '/menu/type/').reply(200, [SOUPS, WINES, DESSERTS, FISH]);
		backend.on('GET', DELIVERY_TERMS).reply(200, aDeliveryTerms());
	};
}

async function openOrderPage(viewportWidth?: number): Promise<FakeBackend> {
	const { backend } = await renderApp('/order', { viewportWidth, replies: dishesToOrder(ZUREK, ROSOL, DORSZ) });

	backend.on('POST', VALIDATE_ORDER).reply(200, null);

	return backend;
}

/** Dish names shown in the dish list (each dish's name is a heading there). */
function listedDishes(): string[] {
	return ALL_DISHES.filter((name) => screen.queryByRole('heading', { name, level: 5 }) !== null);
}

async function orderDish(user: User, backend: FakeBackend, name: string): Promise<void> {
	await user.click(screen.getByRole('button', { name: `Zamów: ${name}` }));
	await backend.settled();
}

/** The test window is narrower than 1200 px, so the basket opens in a dialog. */
async function openBasket(user: User): Promise<Queries> {
	await user.click(screen.getByRole('button', { name: 'Koszyk' }));

	return within(screen.getByRole('dialog'));
}

async function addPortionInBasket(user: User, backend: FakeBackend, basket: Queries): Promise<void> {
	await user.click(basket.getByRole('button', { name: 'Zwiększ ilość w koszyku: Żurek' }));
	await backend.settled();
}

/** What the backend was asked about, oldest first. */
function checks(backend: FakeBackend): unknown[] {
	return backend.requests('POST', VALIDATE_ORDER).map(({ body }) => body);
}

describe('Order page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('names the quantity and order buttons of each dish after the dish', async () => {
		await renderApp('/order', {
			replies: dishesToOrder(
				aDishOrderView({ id: 1, name: 'Żurek', typeId: 1 }),
				aDishOrderView({ id: 2, name: 'Rosół', typeId: 1 }),
			),
		});

		const expected = [
			'Zmniejsz ilość: Żurek',
			'Zwiększ ilość: Żurek',
			'Zamów: Żurek',
			'Zmniejsz ilość: Rosół',
			'Zwiększ ilość: Rosół',
			'Zamów: Rosół',
		];

		expect(expected.filter((name) => screen.queryByRole('button', { name }) !== null)).toEqual(expected);
	});

	it('names the basket quantity buttons after the dish', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/order', {
			replies: dishesToOrder(aDishOrderView({ id: 1, name: 'Żurek', typeId: 1 })),
		});

		backend.on('POST', VALIDATE_ORDER).reply(200, null);

		await user.click(screen.getByRole('button', { name: 'Zamów: Żurek' }));
		await backend.settled();
		await user.click(screen.getByRole('button', { name: 'Koszyk' }));

		const expected = ['Zmniejsz ilość w koszyku: Żurek', 'Zwiększ ilość w koszyku: Żurek'];

		expect(expected.filter((name) => screen.queryByRole('button', { name }) !== null)).toEqual(expected);
	});

	it('opens the dish search with the search button', async () => {
		const user = userEvent.setup();

		await renderApp('/order', { replies: dishesToOrder(aDishOrderView({ typeId: 1 })) });

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));

		expect(screen.queryByRole('textbox', { name: 'Szukaj' })).toBeInTheDocument();
	});

	it('closes the dish search with the close button', async () => {
		const user = userEvent.setup();

		await renderApp('/order', { replies: dishesToOrder(aDishOrderView({ typeId: 1 })) });

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await user.click(screen.getByRole('button', { name: 'Zamknij wyszukiwanie' }));

		expect(screen.queryByRole('tab', { name: 'Zupy' })).toBeInTheDocument();
		expect(screen.queryByRole('textbox', { name: 'Szukaj' })).not.toBeInTheDocument();
	});

	it('shows the soups again when the search is closed, whichever tab was chosen before', async () => {
		const user = userEvent.setup();

		await openOrderPage();

		await user.click(screen.getByRole('tab', { name: 'Ryby' }));
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await user.type(screen.getByRole('textbox', { name: 'Szukaj' }), 'dor');
		await user.click(screen.getByRole('button', { name: 'Zamknij wyszukiwanie' }));

		expect(listedDishes()).toEqual(['Żurek', 'Rosół']);
	});

	it('opens the search empty again after it was closed with a phrase', async () => {
		const user = userEvent.setup();

		await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await user.type(screen.getByRole('textbox', { name: 'Szukaj' }), 'dor');
		await user.click(screen.getByRole('button', { name: 'Zamknij wyszukiwanie' }));
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));

		expect(screen.getByRole('textbox', { name: 'Szukaj' })).toHaveValue('');
		expect(listedDishes()).toEqual(['Żurek', 'Rosół']);
	});

	it('shows the soups when the page opens', async () => {
		await openOrderPage();

		expect(listedDishes()).toEqual(['Żurek', 'Rosół']);
	});

	it('shows the dishes of the category whose tab is chosen', async () => {
		const user = userEvent.setup();

		await openOrderPage();

		await user.click(screen.getByRole('tab', { name: 'Ryby' }));

		expect(listedDishes()).toEqual(['Dorsz']);
	});

	it('shows the dishes of a type added later under its tab', async () => {
		const user = userEvent.setup();

		await renderApp('/order', {
			replies: dishesToOrder(ZUREK, aDishOrderView({ id: 9, name: 'Riesling', typeId: 7 })),
		});

		await user.click(screen.getByRole('tab', { name: 'Wina' }));

		expect(screen.queryByRole('heading', { name: 'Riesling', level: 5 })).toBeInTheDocument();
		expect(listedDishes()).toEqual([]);
	});

	it('has a tab for each type on the menu, in the order the backend lists them', async () => {
		await openOrderPage();

		expect(screen.getAllByRole('tab').map((tab) => tab.textContent?.trim())).toEqual(['Zupy', 'Wina', 'Ryby']);
	});

	it('finds dishes of every category by three or more letters of their name', async () => {
		const user = userEvent.setup();

		await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await user.type(screen.getByRole('textbox', { name: 'Szukaj' }), 'DOR');

		expect(listedDishes()).toEqual(['Dorsz']);
	});

	it('keeps the soups listed while the search phrase is shorter than three letters', async () => {
		const user = userEvent.setup();

		await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await user.type(screen.getByRole('textbox', { name: 'Szukaj' }), 'do');

		expect(listedDishes()).toEqual(['Żurek', 'Rosół']);
	});

	it.each([
		['removed', '{Backspace}{Backspace}{Backspace}'],
		['cut to two letters', '{Backspace}'],
	])('shows the soups again when the search phrase is %s', async (_change, keys) => {
		const user = userEvent.setup();

		await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await user.type(screen.getByRole('textbox', { name: 'Szukaj' }), 'dor');
		await user.keyboard(keys);

		expect(listedDishes()).toEqual(['Żurek', 'Rosół']);
	});

	it('raises the price shown for a dish with each portion added', async () => {
		const user = userEvent.setup();

		await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Zwiększ ilość: Żurek' }));

		expect(screen.queryByText('37,00 zł')).toBeInTheDocument();
	});

	it('lowers the price shown for a dish when a portion is taken away', async () => {
		const user = userEvent.setup();

		await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Zwiększ ilość: Żurek' }));
		await user.click(screen.getByRole('button', { name: 'Zwiększ ilość: Żurek' }));
		await user.click(screen.getByRole('button', { name: 'Zmniejsz ilość: Żurek' }));

		expect(screen.queryByText('37,00 zł')).toBeInTheDocument();
	});

	it('does not let the number of portions go below one', async () => {
		await openOrderPage();

		expect(screen.getByRole('button', { name: 'Zmniejsz ilość: Żurek' }).hasAttribute('disabled')).toBe(true);
	});

	it('asks the backend whether the dish can be ordered, with the number of portions and the price of one', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Zwiększ ilość: Żurek' }));
		await orderDish(user, backend, 'Żurek');

		const bodies = backend.requests('POST', VALIDATE_ORDER).map((request) => request.body);

		expect(bodies).toEqual([{ dishId: 1, name: 'Żurek', amount: 2, price: 18.5 }]);
	});

	it('puts the dish into the basket with its portions and price once the backend accepts it', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Zwiększ ilość: Żurek' }));
		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		expect(basket.queryByText('2x')).toBeInTheDocument();
		expect(basket.queryByText('Żurek')).toBeInTheDocument();
		expect(basket.queryByText('37,00 zł')).toBeInTheDocument();
	});

	it('shows why the backend refuses the dish and leaves the basket empty', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		backend.on('POST', VALIDATE_ORDER).reply(400, { message: 'test.noStock' });

		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		expect(screen.queryByText('Brak składników do przygotowania dania')).toBeInTheDocument();
		expect(basket.queryByText('Koszyk jest pusty')).toBeInTheDocument();
	});

	it("shows only the general message, not the server's own text, when the server fails while checking the dish", async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		backend.on('POST', VALIDATE_ORDER).reply(500, aServerError({ message: 'Connection refused' }));

		await orderDish(user, backend, 'Żurek');

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Connection refused')).not.toBeInTheDocument();
	});

	it('shows the general message when the dish check fails without an error body', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		backend.on('POST', VALIDATE_ORDER).reply(502, null);

		await orderDish(user, backend, 'Żurek');

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
	});

	it('keeps the portions chosen for a dish when another tab is chosen and back', async () => {
		const user = userEvent.setup();

		await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Zwiększ ilość: Żurek' }));
		await user.click(screen.getByRole('tab', { name: 'Ryby' }));
		await user.click(screen.getByRole('tab', { name: 'Zupy' }));

		expect(screen.queryByText('37,00 zł')).toBeInTheDocument();
	});

	it('keeps the reason for a refusal next to the refused dish when the search results change', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		backend.on('POST', VALIDATE_ORDER).reply(400, { message: 'test.noStock' });
		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await user.type(screen.getByRole('textbox', { name: 'Szukaj' }), 'żur');
		await orderDish(user, backend, 'Żurek');

		await user.clear(screen.getByRole('textbox', { name: 'Szukaj' }));
		await user.type(screen.getByRole('textbox', { name: 'Szukaj' }), 'ros');

		expect(listedDishes()).toEqual(['Rosół']);
		expect(screen.queryByText('Brak składników do przygotowania dania')).not.toBeInTheDocument();
	});

	it('adds up the portions when the same dish is ordered again', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await orderDish(user, backend, 'Żurek');
		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		expect(basket.queryByText('2x')).toBeInTheDocument();
	});

	it('checks the portions in the basket together with the new ones', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await orderDish(user, backend, 'Żurek');
		backend.on('POST', VALIDATE_ORDER).reply(400, { message: 'errors.dish.soldOut' });
		await orderDish(user, backend, 'Żurek');

		expect(checks(backend)).toMatchObject([{ amount: 1 }, { amount: 2 }]);
		expect(screen.queryByText(SOLD_OUT)).toBeInTheDocument();
		expect((await openBasket(user)).queryByText('1x')).toBeInTheDocument();
	});

	it('takes the reason for a refusal away once the dish is accepted', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		backend.on('POST', VALIDATE_ORDER).reply(400, { message: 'errors.dish.soldOut' });
		await orderDish(user, backend, 'Żurek');
		backend.on('POST', VALIDATE_ORDER).reply(200, null);
		await orderDish(user, backend, 'Żurek');

		expect(screen.queryByText(SOLD_OUT)).not.toBeInTheDocument();
	});

	it('adds the delivery fee to the total of the basket', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await orderDish(user, backend, 'Żurek');
		await orderDish(user, backend, 'Rosół');

		const basket = await openBasket(user);

		expect(basket.queryByText('5,00 zł')).toBeInTheDocument();
		expect(basket.queryByText('38,50 zł')).toBeInTheDocument();
	});

	it('tells how much is missing to the minimum order and keeps checkout disabled below it', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await orderDish(user, backend, 'Rosół');

		const basket = await openBasket(user);

		expect(
			basket.queryByText(
				'Minimalna wartość zamówienia z dostawą wynosi 30 zł (brakuje 10,00 zł). Dodaj dania do koszyka.',
			),
		).toBeInTheDocument();
		expect(basket.getByRole('button', { name: 'Przejdź do kasy' }).hasAttribute('disabled')).toBe(true);
	});

	it("asks for the restaurant's own fee and minimum", async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/order', {
			replies: (replies) => {
				dishesToOrder(ZUREK)(replies);
				replies
					.on('GET', DELIVERY_TERMS)
					.reply(200, aDeliveryTerms({ deliveryFee: 7.5, minimalDeliveryPrice: 40.5 }));
			},
		});

		backend.on('POST', VALIDATE_ORDER).reply(200, null);
		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		expect(basket.queryByText('7,50 zł')).toBeInTheDocument();
		expect(
			basket.queryByText(
				'Minimalna wartość zamówienia z dostawą wynosi 40,50 zł (brakuje 14,50 zł). Dodaj dania do koszyka.',
			),
		).toBeInTheDocument();
	});

	it('keeps checkout disabled when the delivery terms cannot be loaded', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/order', {
			replies: (replies) => {
				dishesToOrder(DORSZ)(replies);
				replies.on('GET', DELIVERY_TERMS).reply(500, null);
			},
		});

		backend.on('POST', VALIDATE_ORDER).reply(200, null);
		await user.click(screen.getByRole('tab', { name: 'Ryby' }));
		await orderDish(user, backend, 'Dorsz');

		const basket = await openBasket(user);

		expect(basket.getByRole('button', { name: 'Przejdź do kasy' }).hasAttribute('disabled')).toBe(true);
	});

	it('opens the order form from the basket once the minimum order is reached', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage(1201);

		backend.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo());
		await orderDish(user, backend, 'Żurek');
		await orderDish(user, backend, 'Rosół');

		await user.click(screen.getByRole('button', { name: 'Przejdź do kasy' }));
		await backend.settled();

		expect(screen.queryByRole('heading', { name: 'Formularz zamówienia' })).toBeInTheDocument();
	});

	it('no longer offers checkout in the basket once the order form is open', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage(1201);

		backend.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo());
		await orderDish(user, backend, 'Żurek');
		await orderDish(user, backend, 'Rosół');

		await user.click(screen.getByRole('button', { name: 'Przejdź do kasy' }));
		await backend.settled();

		expect(screen.queryByRole('button', { name: 'Przejdź do kasy' })).not.toBeInTheDocument();
	});

	it('closes the basket dialog when checkout is chosen in it', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		backend.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo());
		await orderDish(user, backend, 'Żurek');
		await orderDish(user, backend, 'Rosół');

		const basket = await openBasket(user);

		await user.click(basket.getByRole('button', { name: 'Przejdź do kasy' }));
		await backend.settled();

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: 'Formularz zamówienia' })).toBeInTheDocument();
	});

	it('adds a portion from the basket', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		await addPortionInBasket(user, backend, basket);

		expect(basket.queryByText('2x')).toBeInTheDocument();
		expect(basket.queryByText('37,00 zł')).toBeInTheDocument();
		expect(checks(backend)).toMatchObject([{ amount: 1 }, { amount: 2 }]);
	});

	it('counts every one of two quick clicks on the basket button, each with its own check', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);
		const slow = backend.on('POST', VALIDATE_ORDER).replyLater(200, null);

		await user.dblClick(basket.getByRole('button', { name: 'Zwiększ ilość w koszyku: Żurek' }));
		slow.release();
		await vi.waitFor(() => expect(checks(backend)).toMatchObject([{ amount: 1 }, { amount: 2 }, { amount: 3 }]));
		await backend.settled();

		expect(basket.queryByText('3x')).toBeInTheDocument();
	});

	it('shows in the basket why another portion is refused and keeps the portions', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		backend.on('POST', VALIDATE_ORDER).reply(400, { message: 'errors.dish.soldOut' });
		await addPortionInBasket(user, backend, basket);

		expect(basket.queryByText(SOLD_OUT)).toBeInTheDocument();
		expect(basket.queryByText('1x')).toBeInTheDocument();
	});

	it('takes the reason out of the basket when a portion is taken away', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Zwiększ ilość: Żurek' }));
		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		backend.on('POST', VALIDATE_ORDER).reply(400, { message: 'errors.dish.soldOut' });
		await addPortionInBasket(user, backend, basket);
		await user.click(basket.getByRole('button', { name: 'Zmniejsz ilość w koszyku: Żurek' }));

		expect(basket.queryByText('1x')).toBeInTheDocument();
		expect(basket.queryByText(SOLD_OUT)).not.toBeInTheDocument();
	});

	it('takes a portion away from the basket', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Zwiększ ilość: Żurek' }));
		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		await user.click(basket.getByRole('button', { name: 'Zmniejsz ilość w koszyku: Żurek' }));

		expect(basket.queryByText('1x')).toBeInTheDocument();
		expect(basket.queryByText('18,50 zł')).toBeInTheDocument();
	});

	it('removes the dish from the basket when its last portion is taken away', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		await user.click(basket.getByRole('button', { name: 'Zmniejsz ilość w koszyku: Żurek' }));

		expect(basket.queryByText('Koszyk jest pusty')).toBeInTheDocument();
		expect(basket.queryByText('Żurek')).not.toBeInTheDocument();
	});

	it('shows the basket beside the dishes in a window at least 1200 px wide', async () => {
		await openOrderPage(1200);

		expect(screen.queryByRole('heading', { name: 'Zamówienie', level: 4 })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Koszyk' })).not.toBeInTheDocument();
	});

	it('offers the basket behind a button in a window narrower than 1200 px', async () => {
		await openOrderPage(1199);

		expect(screen.queryByRole('button', { name: 'Koszyk' })).toBeInTheDocument();
		expect(screen.queryByRole('heading', { name: 'Zamówienie', level: 4 })).not.toBeInTheDocument();
	});

	it('puts a dish ordered from the search results into the basket', async () => {
		const user = userEvent.setup();
		const backend = await openOrderPage();

		await user.click(screen.getByRole('button', { name: 'Szukaj' }));
		await user.type(screen.getByRole('textbox', { name: 'Szukaj' }), 'żur');

		await orderDish(user, backend, 'Żurek');

		const basket = await openBasket(user);

		expect(basket.queryByText('1x')).toBeInTheDocument();
		expect(basket.queryByText('Żurek')).toBeInTheDocument();
	});
});
