import {DishOrderView} from '../../app/model/dish/dish-order-view';

export function aDishOrderView(overrides: Partial<DishOrderView> = {}): DishOrderView {
  return {
    id: 1,
    imageUrl: 'https://example.test/pierogi.jpg',
    name: 'Pierogi ruskie',
    type: 'Danie główne',
    ingredients: 'ciasto, ziemniaki, twaróg, cebula',
    amount: 1,
    price: 25,
    ...overrides,
  };
}
