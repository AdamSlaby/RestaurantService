import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { NewSupply } from '../model/supply/new-supply';
import { SupplyInfo } from '../model/supply/supply-info';
import { API_URL } from './api-url';

@Injectable({
	providedIn: 'root',
})
export class SupplyService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/supply`;
	private GET_ALL_SUPPLIES = `${this.COMMON_URL}/list/`;
	private ADD_SUPPLY = `${this.COMMON_URL}/`;
	private UPDATE_SUPPLY = `${this.COMMON_URL}/`;

	getAllSupplies(restaurantId: any): Observable<SupplyInfo[]> {
		return this.http.get<SupplyInfo[]>(this.GET_ALL_SUPPLIES + restaurantId);
	}

	addSupply(supply: NewSupply): Observable<SupplyInfo> {
		return this.http.post<SupplyInfo>(this.ADD_SUPPLY, supply);
	}

	updateSupply(supply: SupplyInfo): Observable<any> {
		return this.http.put<any>(this.UPDATE_SUPPLY, supply);
	}
}
