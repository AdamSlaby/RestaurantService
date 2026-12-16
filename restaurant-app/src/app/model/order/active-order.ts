import { DishShortInfo } from '../dish/dish-short-info';

export interface ActiveOrder {
	id: number;
	dishesInfo: DishShortInfo[];
	orderType: string;
	orderDate: Date;
}
