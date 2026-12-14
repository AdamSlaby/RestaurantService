/** A row of the worker order list (`POST /order/list`): times as the backend's zone-less UTC strings. */
export function anOrderShortInfo(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: 1,
    type: 'Online',
    price: 37,
    orderDate: '2026-12-14T17:30:00',
    completed: false,
    ...overrides,
  };
}

/** An online order's details as `GET /order/info/{id}?type=Online` returns them. */
export function anOnlineOrderInfo(overrides: Record<string, unknown> = {}): {onlineOrder: Record<string, unknown>} {
  return {
    onlineOrder: {
      id: 1,
      restaurantInfo: {restaurantId: 1, city: 'Kraków', street: 'Floriańska'},
      name: 'Jan',
      surname: 'Kowalski',
      email: 'jan.kowalski@example.pl',
      phoneNr: '123456789',
      address: {city: 'Kraków', street: 'Długa', houseNr: '5', flatNr: '2', postcode: '31-147'},
      floor: null,
      orderDate: '2026-12-14T17:30:00',
      paid: false,
      deliveryDate: null,
      paymentMethod: 'Gotówka',
      orders: [{dishId: 1, name: 'Żurek', amount: 2, price: 37}],
      price: 37,
      ...overrides,
    },
  };
}

/** A restaurant order's details as `GET /order/info/{id}?type=Restaurant` returns them. */
export function aRestaurantOrderInfo(overrides: Record<string, unknown> = {}): {restaurantOrder: Record<string, unknown>} {
  return {
    restaurantOrder: {
      id: 2,
      tableId: 4,
      restaurantInfo: {restaurantId: 1, city: 'Kraków', street: 'Floriańska'},
      orderDate: '2026-12-14T18:00:00',
      deliveryDate: null,
      orders: [{dishId: 2, name: 'Pierogi ruskie', amount: 1, price: 24}],
      price: 24,
      ...overrides,
    },
  };
}
