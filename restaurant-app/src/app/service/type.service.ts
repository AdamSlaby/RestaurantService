import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { errorsShownByPage } from '../interceptor/request-kind';
import { Type } from '../model/meal/type';
import { API_URL } from './api-url';

@Injectable({
	providedIn: 'root',
})
export class TypeService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/menu/type`;
	private GET_ALL_TYPES = `${this.COMMON_URL}/`;
	private ADD_TYPE = `${this.COMMON_URL}/`;
	private UPDATE_TYPE = `${this.COMMON_URL}/`;

	getAllTypes(): Observable<Type[]> {
		return this.http.get<Type[]>(this.GET_ALL_TYPES);
	}

	addType(type: string): Observable<Type> {
		return this.http.post<Type>(this.ADD_TYPE, type, { context: errorsShownByPage() });
	}

	updateType(type: string, typeId: number): Observable<Type> {
		return this.http.put<Type>(this.UPDATE_TYPE + typeId, type, { context: errorsShownByPage() });
	}
}
