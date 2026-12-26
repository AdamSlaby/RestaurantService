import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { errorsShownByPage } from '../interceptor/request-kind';
import { Type, TypeNames } from '../model/meal/type';
import { API_URL } from './api-url';

@Service()
export class TypeService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/menu/type`;
	private GET_ALL_TYPES = `${this.COMMON_URL}/`;
	private ADD_TYPE = `${this.COMMON_URL}/`;
	private UPDATE_TYPE = `${this.COMMON_URL}/`;

	public getAllTypes(): Observable<Type[]> {
		return this.http.get<Type[]>(this.GET_ALL_TYPES, { context: publicRequest() });
	}

	public addType(names: TypeNames): Observable<Type> {
		return this.http.post<Type>(this.ADD_TYPE, { names }, { context: errorsShownByPage() });
	}

	public updateType(names: TypeNames, typeId: number): Observable<Type> {
		return this.http.put<Type>(this.UPDATE_TYPE + typeId, { names }, { context: errorsShownByPage() });
	}
}
