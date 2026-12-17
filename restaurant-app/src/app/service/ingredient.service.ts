import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { IngredientInfo } from '../model/meal/ingredient-info';
import { API_URL } from './api-url';

@Injectable({
	providedIn: 'root',
})
export class IngredientService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/menu/ingredient`;
	private GET_ALL_INGREDIENTS = `${this.COMMON_URL}/`;
	private GET_ALL_INGREDIENTS_MAP = `${this.COMMON_URL}/map`;

	getAllIngredients(): Observable<IngredientInfo[]> {
		return this.http.get<IngredientInfo[]>(this.GET_ALL_INGREDIENTS);
	}

	getAllIngredientsMap(): Observable<Map<number, string>> {
		return this.http.get<Map<number, string>>(this.GET_ALL_INGREDIENTS_MAP);
	}
}
