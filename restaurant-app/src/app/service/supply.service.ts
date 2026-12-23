import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { errorsShownByPage } from '../interceptor/request-kind';
import { NewSupply } from '../model/supply/new-supply';
import { SupplyChange, SupplyInfo } from '../model/supply/supply-info';
import { API_URL } from './api-url';

@Service()
export class SupplyService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/supply`;
	private GET_ALL_SUPPLIES = `${this.COMMON_URL}/list/`;
	private ADD_SUPPLY = `${this.COMMON_URL}/`;
	private UPDATE_SUPPLY = `${this.COMMON_URL}/`;

	public getAllSupplies(restaurantId: string | null): Observable<SupplyInfo[]> {
		return this.http.get<SupplyInfo[]>(this.GET_ALL_SUPPLIES + restaurantId);
	}

	public addSupply(supply: NewSupply): Observable<SupplyInfo> {
		return this.http.post<SupplyInfo>(this.ADD_SUPPLY, supply, { context: errorsShownByPage() });
	}

	public updateSupply(supply: SupplyChange): Observable<void> {
		return this.http.put<void>(this.UPDATE_SUPPLY, supply);
	}
}
