import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { Unit } from '../model/meal/unit';
import { API_URL } from './api-url';

@Injectable({
	providedIn: 'root',
})
export class UnitService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/menu/unit`;
	private GET_ALL_UNITS = `${this.COMMON_URL}/`;

	private INVOICE_COMMON_URL = `${API_URL}/supply/unit`;
	private GET_ALL_INVOICE_UNITS = `${this.INVOICE_COMMON_URL}/`;

	getAllUnits(): Observable<Unit[]> {
		return this.http.get<Unit[]>(this.GET_ALL_UNITS);
	}

	getAllInvoiceUnits(): Observable<Unit[]> {
		return this.http.get<Unit[]>(this.GET_ALL_INVOICE_UNITS);
	}
}
