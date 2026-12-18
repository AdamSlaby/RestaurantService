import { TestBed } from '@angular/core/testing';

import { aDishOrderView } from '../../testing/builders/dish-order-view';
import { BasketStore } from './basket.store';

describe('BasketStore', () => {
	let basket: InstanceType<typeof BasketStore>;

	beforeEach(() => {
		basket = TestBed.inject(BasketStore);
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

	describe('setDishes', () => {
		it('replaces the dish list', () => {
			const dishes = [
				aDishOrderView({ id: 1, name: 'Pierogi ruskie' }),
				aDishOrderView({ id: 2, name: 'Żurek' }),
			];

			basket.setDishes(dishes);

			expect(basket.dishes()).toEqual(dishes);
		});
	});
});
