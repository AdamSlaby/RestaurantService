import { TestBed } from '@angular/core/testing';

import { Observable, of, throwError } from 'rxjs';

import { aDeliveryTerms } from '../../testing/builders/delivery-terms';
import { aDishOrderView } from '../../testing/builders/dish-order-view';
import { DishOrderView } from '../model/dish/dish-order-view';
import { DeliveryTerms } from '../model/restaurant/delivery-terms';
import { MealService } from '../service/meal.service';
import { MenuService } from '../service/menu.service';
import { RestaurantService } from '../service/restaurant.service';
import { BasketStore } from './basket.store';

/** A basket whose menu answers each load with what `menu` gives. */
function aBasketWithMenu(menu: () => Observable<DishOrderView[]>): InstanceType<typeof BasketStore> {
	TestBed.resetTestingModule();
	TestBed.configureTestingModule({
		providers: [{ provide: MenuService, useValue: { getDisheOrderViewsFromMenu: menu } }],
	});

	return TestBed.inject(BasketStore);
}

describe('BasketStore', () => {
	let basket: InstanceType<typeof BasketStore>;

	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [
				{
					provide: RestaurantService,
					useValue: { getDeliveryTerms: (): Observable<DeliveryTerms> => of(aDeliveryTerms()) },
				},
			],
		});
		basket = TestBed.inject(BasketStore);
		basket.loadDeliveryTerms();
	});

	describe('basket', () => {
		it('is empty when the store is created', () => {
			const result = [...basket.basket().entries()];

			expect(result).toEqual([]);
		});
	});

	describe('dishes', () => {
		it('is empty when the store is created', () => {
			const result = basket.dishes();

			expect(result).toEqual([]);
		});
	});

	describe('addOrder', () => {
		it('adds a new dish as an order for its amount at amount × unit price', () => {
			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 2, price: 18 }));

			expect([...basket.basket().entries()]).toEqual([[7, { dishId: 7, name: 'Żurek', amount: 2, price: 36 }]]);
		});

		it('adds to the existing order when the same dish is added again, at the unit price already in the basket', () => {
			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 2, price: 18 }));

			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 3, price: 20 }));

			expect(basket.basket().get(7)).toEqual({ dishId: 7, name: 'Żurek', amount: 5, price: 90 });
		});

		it('keeps different dishes as separate orders', () => {
			basket.addOrder(aDishOrderView({ id: 1, name: 'Pierogi ruskie', amount: 1, price: 25 }));

			basket.addOrder(aDishOrderView({ id: 2, name: 'Żurek', amount: 1, price: 18 }));

			expect([...basket.basket().entries()]).toEqual([
				[1, { dishId: 1, name: 'Pierogi ruskie', amount: 1, price: 25 }],
				[2, { dishId: 2, name: 'Żurek', amount: 1, price: 18 }],
			]);
		});

		it('gives a new basket and leaves the one read before unchanged', () => {
			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 2, price: 18 }));

			const before = basket.basket();

			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 1, price: 18 }));

			expect([...before.values()]).toEqual([{ dishId: 7, name: 'Żurek', amount: 2, price: 36 }]);
		});
	});

	describe('addPortion', () => {
		it('adds one portion to the order at its unit price', () => {
			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 2, price: 18 }));

			basket.addPortion(7);

			expect(basket.basket().get(7)).toEqual({ dishId: 7, name: 'Żurek', amount: 3, price: 54 });
		});

		it('changes nothing for a dish that is not in the basket', () => {
			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 1, price: 18 }));

			basket.addPortion(8);

			expect([...basket.basket().keys()]).toEqual([7]);
		});
	});

	describe('prices in whole grosze', () => {
		it.each([1, 2, 3, 4, 5, 6, 7, 8, 9])(
			'keeps %i portions at 18.10 zł exact, however they were added',
			(amount) => {
				const exact = (1810 * amount) / 100;

				basket.addOrder(aDishOrderView({ id: 1, amount, price: 18.1 }));
				basket.addOrder(aDishOrderView({ id: 2, amount: 1, price: 18.1 }));
				basket.addOrder(aDishOrderView({ id: 3, amount: 10, price: 18.1 }));

				for (let portion = 1; portion < amount; portion++) {
					basket.addPortion(2);
				}

				for (let portion = 10; portion > amount; portion--) {
					basket.removePortion(3);
				}

				expect([...basket.basket().values()].map(({ price }) => price)).toEqual([exact, exact, exact]);
			},
		);

		it('adds up the full price exactly', () => {
			basket.addOrder(aDishOrderView({ id: 1, amount: 1, price: 0.1 }));
			basket.addOrder(aDishOrderView({ id: 2, amount: 1, price: 18.1 }));
			basket.addOrder(aDishOrderView({ id: 3, amount: 1, price: 36.2 }));

			expect(basket.fullPrice()).toBe(59.4);
		});
	});

	describe('orderPortion', () => {
		it('asks about the unit price in whole grosze, as the backend refuses a longer fraction', async () => {
			const validateOrder = vi.spyOn(TestBed.inject(MealService), 'validateOrder').mockReturnValue(of(undefined));

			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 1, price: 18.1 }));
			basket.addPortion(7);
			basket.addPortion(7);

			await basket.orderPortion(7);

			expect(validateOrder.mock.lastCall?.[1]).toEqual({ dishId: 7, name: 'Żurek', amount: 4, price: 18.1 });
		});

		it('asks nothing about a dish that is not in the basket', async () => {
			const validateOrder = vi.spyOn(TestBed.inject(MealService), 'validateOrder');

			const refusal = await basket.orderPortion(7);

			expect(refusal).toBeNull();
			expect(validateOrder).not.toHaveBeenCalled();
		});
	});

	describe('removePortion', () => {
		it('takes one portion off the order at its unit price', () => {
			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 3, price: 18 }));

			basket.removePortion(7);

			expect(basket.basket().get(7)).toEqual({ dishId: 7, name: 'Żurek', amount: 2, price: 36 });
		});

		it('takes the order out of the basket when it had one portion', () => {
			basket.addOrder(aDishOrderView({ id: 1, name: 'Pierogi ruskie', amount: 1, price: 25 }));
			basket.addOrder(aDishOrderView({ id: 7, name: 'Żurek', amount: 1, price: 18 }));

			basket.removePortion(7);

			expect([...basket.basket().keys()]).toEqual([1]);
		});
	});

	describe('empty', () => {
		it('takes every order out of the basket', () => {
			basket.addOrder(aDishOrderView({ id: 1 }));
			basket.addOrder(aDishOrderView({ id: 2 }));

			basket.empty();

			expect([...basket.basket().entries()]).toEqual([]);
		});
	});

	describe('fullPrice', () => {
		it('is the delivery fee alone for an empty basket', () => {
			const result = basket.fullPrice();

			expect(result).toBe(5);
		});

		it('adds up the orders and the delivery fee', () => {
			basket.addOrder(aDishOrderView({ id: 1, amount: 2, price: 18.5 }));
			basket.addOrder(aDishOrderView({ id: 2, amount: 1, price: 24 }));

			const result = basket.fullPrice();

			expect(result).toBe(66);
		});
	});

	describe('belowMinimum', () => {
		const cases: [number, boolean][] = [
			[24.99, true],
			[25, false],
		];

		cases.forEach(([price, expected]) => {
			it(`is ${expected} for dishes at ${price} zł, ${price + 5} zł with the delivery fee`, () => {
				basket.addOrder(aDishOrderView({ id: 1, amount: 1, price }));

				const result = basket.belowMinimum();

				expect(result).toBe(expected);
			});
		});
	});

	describe('loadDishes', () => {
		it('takes the dishes of the current menu', () => {
			const dishes = [
				aDishOrderView({ id: 1, name: 'Pierogi ruskie' }),
				aDishOrderView({ id: 2, name: 'Żurek' }),
			];
			const store = aBasketWithMenu(() => of(dishes));

			store.loadDishes();

			expect(store.dishes()).toEqual(dishes);
		});

		it('loads the menu again after a load that failed', () => {
			const dishes = [aDishOrderView({ id: 2, name: 'Żurek' })];
			const answers = [throwError(() => new Error('offline')), of(dishes)];
			const store = aBasketWithMenu(() => answers.shift() ?? of([]));

			store.loadDishes();
			store.loadDishes();

			expect(store.dishes()).toEqual(dishes);
		});
	});

	describe('dishById', () => {
		it('finds a dish of the menu by its id', () => {
			const zurek = aDishOrderView({ id: 2, name: 'Żurek' });
			const store = aBasketWithMenu(() => of([aDishOrderView({ id: 1 }), zurek]));

			store.loadDishes();

			expect(store.dishById().get(2)).toEqual(zurek);
		});
	});
});
