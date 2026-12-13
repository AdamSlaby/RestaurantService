import {IngredientView} from '../../app/model/meal/ingredient-view';
import {MealInfo} from '../../app/model/meal/meal-info';
import {MealShortInfo} from '../../app/model/meal/meal-short-info';
import {MealShortView} from '../../app/model/meal/meal-short-view';

/** A row of the worker meal list (`POST /menu/meal/list`). */
export function aMealShortInfo(overrides: Partial<MealShortInfo> = {}): MealShortInfo {
  return {
    id: 1,
    type: 'Zupy',
    name: 'Żurek',
    price: 18.5,
    ...overrides,
  };
}

/** An ingredient of a meal as the backend sends it, with its unit. */
export function anIngredientView(overrides: Partial<IngredientView> = {}): IngredientView {
  return {
    id: 1,
    name: 'Mąka',
    amount: 50,
    unit: {id: 1, name: 'g'},
    ...overrides,
  };
}

/** A meal's details (`GET /menu/meal/info/{id}`). */
export function aMealInfo(overrides: Partial<MealInfo> = {}): MealInfo {
  return {
    id: 1,
    name: 'Żurek',
    typeId: 1,
    price: 18.5,
    imageUrl: 'https://example.test/zurek.jpg',
    ingredients: [anIngredientView()],
    ...overrides,
  };
}

/** A season's menu as `GET /menu/all` sends it: meals grouped under their type's name. */
export function aMenuView(overrides: {id?: number; season?: string; mealMap?: Record<string, MealShortView[]>} = {}): unknown {
  return {
    id: 1,
    season: 'Zima',
    mealMap: {},
    ...overrides,
  };
}
