import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { map, Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { Dish } from '../model/dish/dish';
import { DishOrderView } from '../model/dish/dish-order-view';
import { MealMenu } from '../model/meal/meal-menu';
import { MealShortView } from '../model/meal/meal-short-view';
import { MenuViewReply } from '../model/menu-view';
import { API_URL } from './api-url';
import { SEASON_WIRE } from './wire-names';

@Service()
export class MenuService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/menu`;
	private GET_DISHES_FROM_MENU = `${this.COMMON_URL}/dishes`;
	private GET_DISH_ORDER_VIEWS_FROM_MENU = `${this.COMMON_URL}/dishes/list`;
	private GET_ALL_MENUS = `${this.COMMON_URL}/all`;
	private ADD_MEAL_TO_MENU = `${this.COMMON_URL}/`;
	private REMOVE_MEAL_FROM_MENU = `${this.COMMON_URL}/`;

	public getDishesFromMenu(): Observable<Dish[]> {
		return this.http.get<Dish[]>(this.GET_DISHES_FROM_MENU, { context: publicRequest() });
	}

	public getDisheOrderViewsFromMenu(): Observable<DishOrderView[]> {
		return this.http.get<DishOrderView[]>(this.GET_DISH_ORDER_VIEWS_FROM_MENU, { context: publicRequest() });
	}

	public getAllMenus(): Observable<MenuViewReply[]> {
		return this.http
			.get<(Omit<MenuViewReply, 'season'> & { season: string })[]>(this.GET_ALL_MENUS)
			.pipe(map((menus) => menus.map((menu) => ({ ...menu, season: SEASON_WIRE.fromWire(menu.season) }))));
	}

	public addMealToMenu(mealMenu: MealMenu): Observable<MealShortView> {
		return this.http.post<MealShortView>(this.ADD_MEAL_TO_MENU, mealMenu);
	}

	public removeMealFromMenu(menuId: number, mealId: number): Observable<void> {
		return this.http.delete<void>(this.REMOVE_MEAL_FROM_MENU + menuId + '?meal=' + mealId);
	}
}
