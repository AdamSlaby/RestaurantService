import { dishRefusals } from './refused-dishes';

const SENT = [{ name: 'Żurek' }, { name: 'Rosół' }];

describe('Dish refusals', () => {
	it('names a refused dish by its place in the sent order and leaves the other errors to their fields', () => {
		const refusals = new Map([
			['email', 'errors.email.invalid'],
			['orders[1].dishId', 'errors.dish.soldOut'],
		]);

		const { errors, refusedDishes } = dishRefusals(refusals, SENT);

		expect(refusedDishes).toEqual([{ name: 'Rosół', message: 'errors.dish.soldOut' }]);
		expect([...errors]).toEqual([['email', 'errors.email.invalid']]);
	});

	it('keeps the refusal of a dish the order did not have as an error', () => {
		const { errors, refusedDishes } = dishRefusals(new Map([['orders[2].dishId', 'errors.dish.soldOut']]), SENT);

		expect(refusedDishes).toEqual([]);
		expect([...errors]).toEqual([['orders[2].dishId', 'errors.dish.soldOut']]);
	});
});
