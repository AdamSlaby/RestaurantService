import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { errorsShownByPage, loadRequest } from '../interceptor/request-kind';
import { Dish } from '../model/dish/dish';
import { DishListView } from '../model/dish/dish-list-view';
import { MealFilters } from '../model/meal/meal-filters';
import { MealInfo } from '../model/meal/meal-info';
import { MealListView } from '../model/meal/meal-list-view';
import { DishCheck } from '../model/order/dish-check';
import { API_URL } from './api-url';

@Service()
export class MealService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/menu/meal`;
	private GET_MEAL_INFO = `${this.COMMON_URL}/info/`;
	private GET_MEALS = `${this.COMMON_URL}/list`;
	private GET_ALL_MEALS = `${this.COMMON_URL}/all`;
	private GET_BEST_MEALS = `${this.COMMON_URL}/best`;
	private ADD_MEAL = `${this.COMMON_URL}/`;
	private UPDATE_MEAL = `${this.COMMON_URL}/`;
	private DELETE_MEAL = `${this.COMMON_URL}/`;
	private VALIDATE_ORDER = `${this.COMMON_URL}/valid/`;

	public getMealInfo(mealId: number): Observable<MealInfo> {
		return this.http.get<MealInfo>(this.GET_MEAL_INFO + mealId);
	}

	public getMeals(filters: MealFilters): Observable<MealListView> {
		return this.http.post<MealListView>(this.GET_MEALS, filters, { context: loadRequest() });
	}

	public getAllMeals(): Observable<DishListView[]> {
		return this.http.get<DishListView[]>(this.GET_ALL_MEALS);
	}

	public getBestMeals(): Observable<Dish[]> {
		return this.http.get<Dish[]>(this.GET_BEST_MEALS, { context: publicRequest() });
	}

	public addMeal(meal: FormData): Observable<void> {
		return this.http.post<void>(this.ADD_MEAL, meal, { context: errorsShownByPage() });
	}

	public updateMeal(meal: FormData, mealId: number): Observable<void> {
		return this.http.patch<void>(this.UPDATE_MEAL + mealId, meal, { context: errorsShownByPage() });
	}

	public deleteMeal(mealId: number): Observable<void> {
		return this.http.delete<void>(this.DELETE_MEAL + mealId, { context: errorsShownByPage() });
	}

	public validateOrder(restaurantId: string | null, order: DishCheck): Observable<void> {
		return this.http.post<void>(this.VALIDATE_ORDER + restaurantId, order, { context: publicRequest() });
	}
}
