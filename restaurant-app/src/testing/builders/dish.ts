import { Dish } from '../../app/model/dish/dish';

export function aDish(overrides: Partial<Dish> = {}): Dish {
	return {
		id: 1,
		name: 'Żurek',
		typeId: 1,
		ingredients: 'żur, kiełbasa, jajko',
		price: 18.5,
		best: false,
		...overrides,
	};
}
