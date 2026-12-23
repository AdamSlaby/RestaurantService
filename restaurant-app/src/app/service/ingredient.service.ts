import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { IngredientInfo } from '../model/meal/ingredient-info';
import { API_URL } from './api-url';

@Service()
export class IngredientService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/menu/ingredient`;
	private GET_ALL_INGREDIENTS = `${this.COMMON_URL}/`;
	private GET_ALL_INGREDIENTS_MAP = `${this.COMMON_URL}/map`;

	public getAllIngredients(): Observable<IngredientInfo[]> {
		return this.http.get<IngredientInfo[]>(this.GET_ALL_INGREDIENTS);
	}

	public getAllIngredientsMap(): Observable<Record<string, string>> {
		return this.http.get<Record<string, string>>(this.GET_ALL_INGREDIENTS_MAP);
	}
}
