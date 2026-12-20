import { MealShortView } from './meal/meal-short-view';

/** A season's menu as the backend sends it: the meals by type name as an object. */
export interface MenuViewReply extends Omit<MenuView, 'mealMap'> {
	mealMap: Record<string, MealShortView[]>;
}

export interface MenuView {
	id: number;
	season: string;
	mealMap: Map<string, MealShortView[]>;
}
