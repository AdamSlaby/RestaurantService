import {anOrderInfo} from '../../testing/builders/order-info';
import {MapperUtility} from './mapper-utility';

describe('MapperUtility', () => {

  describe('mapOrderInfoToOrder', () => {
    it('copies dish id, name, amount and price and drops the isNew flag', () => {
      const info = anOrderInfo({dishId: 7, name: 'Żurek', amount: 3, price: 54, isNew: true});

      const result = MapperUtility.mapOrderInfoToOrder(info);

      expect(result).toEqual({dishId: 7, name: 'Żurek', amount: 3, price: 54});
    });
  });
});
