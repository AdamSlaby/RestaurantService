import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { errorsShownByPage } from '../interceptor/request-kind';
import { AvailableHour } from '../model/reservation/available-hours';
import { Reservation } from '../model/reservation/reservation';
import { ReservationInfo } from '../model/reservation/reservation-info';
import { ReservationShortInfo } from '../model/reservation/reservation-short-info';
import { API_URL } from './api-url';

@Service()
export class ReservationService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/restaurant/reservation`;
	private GET_RESERVATION_INFO = `${this.COMMON_URL}/info/`;
	private GET_RESERVATIONS = `${this.COMMON_URL}/list`;
	private GET_AVAILABLE_HOURS = `${this.COMMON_URL}/hours`;
	private ADD_RESERVATION = `${this.COMMON_URL}/`;
	private DELETE_RESERVATION = `${this.COMMON_URL}/`;

	public getReservationInfo(reservationId: number): Observable<ReservationInfo> {
		return this.http.get<ReservationInfo>(this.GET_RESERVATION_INFO + reservationId, {
			context: errorsShownByPage(),
		});
	}

	public getReservations(day: Temporal.PlainDate, restaurantId: string | null): Observable<ReservationShortInfo[]> {
		if (!restaurantId) {
			return this.http.get<ReservationShortInfo[]>(this.GET_RESERVATIONS + `?date=${day.toString()}`);
		} else {
			return this.http.get<ReservationShortInfo[]>(
				this.GET_RESERVATIONS + `?date=${day.toString()}&restaurant=${restaurantId}`,
			);
		}
	}

	public getAvailableHours(
		day: Temporal.PlainDate,
		peopleNr: number,
		restaurantId: string | null,
	): Observable<AvailableHour[]> {
		return this.http.get<AvailableHour[]>(
			this.GET_AVAILABLE_HOURS + `?date=${day.toString()}&people=${peopleNr}&restaurant=${restaurantId}`,
			{ context: publicRequest() },
		);
	}

	public addReservation(reservation: Reservation): Observable<void> {
		return this.http.post<void>(this.ADD_RESERVATION, reservation, { context: publicRequest() });
	}

	public deleteReservation(reservationId: number): Observable<void> {
		return this.http.delete<void>(this.DELETE_RESERVATION + reservationId, { context: errorsShownByPage() });
	}
}
