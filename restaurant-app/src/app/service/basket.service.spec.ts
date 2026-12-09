import {aDishOrderView} from '../../testing/builders/dish-order-view';
import {Order} from '../model/order/order';
import {BasketService} from './basket.service';

describe('BasketService', () => {
  let basket: BasketService;

  beforeEach(() => {
    basket = new BasketService();
  });

  // The service emits the same Map instance every time, so record a copy of
  // its contents at the moment of each emission.
  function recordBasketEmissions(): Order[][] {
    const emissions: Order[][] = [];
    basket.basket$.subscribe(map => emissions.push([...map.values()].map(order => ({...order}))));
    return emissions;
  }

  describe('basket', () => {
    it('is empty when the service is created', () => {
      const result = [...basket.basket.entries()];

      expect(result).toEqual([]);
    });
  });

  describe('dishes', () => {
    it('is empty when the service is created', () => {
      const result = basket.dishes;

      expect(result).toEqual([]);
    });
  });

  describe('addOrder', () => {
    it('adds a new dish as an order for its amount at amount × unit price', () => {
      basket.addOrder(aDishOrderView({id: 7, name: 'Żurek', amount: 2, price: 18}));

      expect([...basket.basket.entries()]).toEqual([
        [7, {dishId: 7, name: 'Żurek', amount: 2, price: 36}],
      ]);
    });

    it('adds to the existing order when the same dish is added again, at the unit price already in the basket', () => {
      basket.addOrder(aDishOrderView({id: 7, name: 'Żurek', amount: 2, price: 18}));

      basket.addOrder(aDishOrderView({id: 7, name: 'Żurek', amount: 3, price: 20}));

      expect(basket.basket.get(7)).toEqual({dishId: 7, name: 'Żurek', amount: 5, price: 90});
    });

    it('keeps different dishes as separate orders', () => {
      basket.addOrder(aDishOrderView({id: 1, name: 'Pierogi ruskie', amount: 1, price: 25}));

      basket.addOrder(aDishOrderView({id: 2, name: 'Żurek', amount: 1, price: 18}));

      expect([...basket.basket.entries()]).toEqual([
        [1, {dishId: 1, name: 'Pierogi ruskie', amount: 1, price: 25}],
        [2, {dishId: 2, name: 'Żurek', amount: 1, price: 18}],
      ]);
    });

    it('notifies basket$ subscribers with the current basket on subscribe and after every added dish', () => {
      const emissions = recordBasketEmissions();

      basket.addOrder(aDishOrderView({id: 7, name: 'Żurek', amount: 2, price: 18}));
      basket.addOrder(aDishOrderView({id: 7, name: 'Żurek', amount: 1, price: 18}));

      expect(emissions).toEqual([
        [],
        [{dishId: 7, name: 'Żurek', amount: 2, price: 36}],
        [{dishId: 7, name: 'Żurek', amount: 3, price: 54}],
      ]);
    });
  });

  describe('addOrders', () => {
    it('replaces the whole basket and notifies basket$ subscribers', () => {
      basket.addOrder(aDishOrderView({id: 1}));
      const emissions = recordBasketEmissions();
      const replacement = new Map<number, Order>([[2, {dishId: 2, name: 'Żurek', amount: 1, price: 18}]]);

      basket.addOrders(replacement);

      expect([...basket.basket.entries()]).toEqual([[2, {dishId: 2, name: 'Żurek', amount: 1, price: 18}]]);
      expect(emissions.length).toBe(2);
      expect(emissions[1]).toEqual([{dishId: 2, name: 'Żurek', amount: 1, price: 18}]);
    });
  });

  describe('addDishes', () => {
    it('replaces the dish list and notifies dishes$ subscribers', () => {
      const emissions: string[][] = [];
      basket.dishes$.subscribe(dishes => emissions.push(dishes.map(dish => dish.name)));
      const dishes = [aDishOrderView({id: 1, name: 'Pierogi ruskie'}), aDishOrderView({id: 2, name: 'Żurek'})];

      basket.addDishes(dishes);

      expect(basket.dishes).toEqual(dishes);
      expect(emissions).toEqual([[], ['Pierogi ruskie', 'Żurek']]);
    });
  });
});
