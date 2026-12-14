import {SupplyInfo} from '../../app/model/supply/supply-info';

/** An ingredient's stock as `GET /supply/list/{restaurant}` sends it: without the name, which comes from the ingredient map. */
export function aSupply(overrides: Partial<Omit<SupplyInfo, 'ingredientName'>> = {}): Omit<SupplyInfo, 'ingredientName'> {
  return {
    restaurantId: 1,
    ingredientId: 1,
    quantity: 12.5,
    unitId: 1,
    ...overrides,
  };
}
