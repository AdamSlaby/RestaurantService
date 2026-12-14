import {chosenRestaurantId} from './chosen-restaurant';

describe('chosenRestaurantId', () => {
  beforeEach(() => localStorage.clear());

  it('gives the stored restaurant', () => {
    localStorage.setItem('restaurantId', '3');

    const result = chosenRestaurantId();

    expect(result).toBe('3');
  });

  const allRestaurants: [string, string | null][] = [['"null" (Wszystkie)', 'null'], ['an empty text', ''], ['nothing stored', null]];
  allRestaurants.forEach(([name, stored]) => {
    it(`gives null for ${name}`, () => {
      if (stored !== null) {
        localStorage.setItem('restaurantId', stored);
      }

      const result = chosenRestaurantId();

      expect(result).toBeNull();
    });
  });
});
