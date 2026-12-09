import {OrderInfo} from '../../app/model/order/order-info';

export function anOrderInfo(overrides: Partial<OrderInfo> = {}): OrderInfo {
  return {
    dishId: 1,
    name: 'Pierogi ruskie',
    amount: 1,
    price: 25,
    isNew: false,
    ...overrides,
  };
}
