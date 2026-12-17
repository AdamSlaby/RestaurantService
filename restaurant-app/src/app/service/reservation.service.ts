import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { AvailableHour } from '../model/reservation/available-hours';
import { Reservation } from '../model/reservation/reservation';
import { ReservationInfo } from '../model/reservation/reservation-info';
import { ReservationShortInfo } from '../model/reservation/reservation-short-info';
import { API_URL } from './api-url';

@Injectable({
	providedIn: 'root',
})
export class ReservationService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/restaurant/reservation`;
	private GET_RESERVATION_INFO = `${this.COMMON_URL}/info/`;
	private GET_RESERVATIONS = `${this.COMMON_URL}/list`;
	private GET_AVAILABLE_HOURS = `${this.COMMON_URL}/hours`;
	private ADD_RESERVATION = `${this.COMMON_URL}/`;
	private DELETE_RESERVATION = `${this.COMMON_URL}/`;

	getReservationInfo(reservationId: number): Observable<ReservationInfo> {
		return this.http.get<ReservationInfo>(this.GET_RESERVATION_INFO + reservationId);
	}

	getReservations(date: Date, restaurantId: any): Observable<ReservationShortInfo[]> {
		if (!restaurantId) {
			return this.http.get<ReservationShortInfo[]>(this.GET_RESERVATIONS + `?date=${date.toISOString()}`);
		} else {
			return this.http.get<ReservationShortInfo[]>(
				this.GET_RESERVATIONS + `?date=${date.toISOString()}&restaurant=${restaurantId}`,
			);
		}
	}

	getAvailableHours(date: Date, peopleNr: number, restaurantId: any): Observable<AvailableHour[]> {
		return this.http.get<AvailableHour[]>(
			this.GET_AVAILABLE_HOURS + `?date=${date.toISOString()}&people=${peopleNr}&restaurant=${restaurantId}`,
			{ context: publicRequest() },
		);
	}

	addReservation(reservation: Reservation): Observable<any> {
		return this.http.post<any>(this.ADD_RESERVATION, reservation, { context: publicRequest() });
	}

	deleteReservation(reservationId: number): Observable<any> {
		return this.http.delete<any>(this.DELETE_RESERVATION + reservationId);
	}
}
