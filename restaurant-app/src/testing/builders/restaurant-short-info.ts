import {RestaurantShortInfo} from '../../app/model/restaurant/restaurant-short-info';

export function aRestaurantShortInfo(overrides: Partial<RestaurantShortInfo> = {}): RestaurantShortInfo {
  return {
    restaurantId: 1,
    city: 'Kraków',
    street: 'Floriańska',
    ...overrides,
  };
}
