import {RestaurantInfo} from '../../app/model/restaurant/restaurant-info';

export function aRestaurantInfo(overrides: Partial<RestaurantInfo> = {}): RestaurantInfo {
  return {
    email: 'kontakt@restauracja.example',
    phoneNr: '123456789',
    address: {city: 'Kraków', street: 'Floriańska', houseNr: '12', flatNr: '', postcode: '31-019'},
    openingHours: [],
    ...overrides,
  };
}
