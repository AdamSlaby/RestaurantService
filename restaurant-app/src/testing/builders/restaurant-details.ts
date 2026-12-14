/** A day's opening hours as the backend sends them: zone-less wall-clock times. */
export function anOpeningHours(weekDayNr: number, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    hourId: weekDayNr,
    weekDayNr,
    fromHour: '2026-12-15T10:00:00',
    toHour: '2026-12-15T22:00:00',
    ...overrides,
  };
}

/** A restaurant's details as `GET /restaurant/details/{id}` returns them, open 10:00–22:00 every day. */
export function aRestaurantDetails(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    restaurantId: 1,
    email: 'krakow@restauracja.example',
    phoneNr: '123456789',
    deliveryFee: 9.99,
    minimalDeliveryPrice: 40,
    address: {city: 'Kraków', street: 'Floriańska', houseNr: '12', flatNr: '3', postcode: '31-019'},
    openingHours: [1, 2, 3, 4, 5, 6, 7].map(day => anOpeningHours(day)),
    tables: [{id: 1, seatsNr: 4}, {id: 2, seatsNr: 2}],
    ...overrides,
  };
}
