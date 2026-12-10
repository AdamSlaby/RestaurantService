import {Dish} from '../../app/model/dish/dish';

export function aDish(overrides: Partial<Dish> = {}): Dish {
  return {
    id: 1,
    name: 'Żurek',
    type: 'Zupy',
    ingredients: 'żur, kiełbasa, jajko',
    price: 18.5,
    best: false,
    ...overrides,
  };
}
