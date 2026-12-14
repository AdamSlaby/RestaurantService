import {RestaurantInfo} from '../../app/model/restaurant/restaurant-info';
import {OpeningHourReply} from './opening-hour';

/** A restaurant's public details as the backend sends them, opening hours as zone-less strings. */
export type RestaurantInfoReply = Omit<RestaurantInfo, 'openingHours'> & {openingHours: OpeningHourReply[]};

export function aRestaurantInfo(overrides: Partial<RestaurantInfoReply> = {}): RestaurantInfoReply {
  return {
    email: 'kontakt@restauracja.example',
    phoneNr: '123456789',
    address: {city: 'Kraków', street: 'Floriańska', houseNr: '12', flatNr: '', postcode: '31-019'},
    openingHours: [],
    ...overrides,
  };
}
