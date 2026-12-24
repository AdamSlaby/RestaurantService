import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable, Subject } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { actionRequest } from '../interceptor/request-kind';
import { DeliveryTerms } from '../model/restaurant/delivery-terms';
import { Restaurant } from '../model/restaurant/restaurant';
import { RestaurantInfo } from '../model/restaurant/restaurant-info';
import { RestaurantShortInfo } from '../model/restaurant/restaurant-short-info';
import { Table } from '../model/table';
import { API_URL } from './api-url';

@Service()
export class RestaurantService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/restaurant`;
	private GET_RESTAURANT_INFO = `${this.COMMON_URL}/info/`;
	private GET_RESTAURANT_SHORT_INFO = `${this.COMMON_URL}/short/`;
	private GET_DELIVERY_TERMS = `${this.COMMON_URL}/delivery-terms/`;
	private GET_TABLE = `${this.COMMON_URL}/table`;
	private GET_ALL_TABLES = `${this.COMMON_URL}/tables/`;
	private GET_RESTAURANT = `${this.COMMON_URL}/details/`;
	private GET_ALL_RESTAURANTS = `${this.COMMON_URL}/`;
	private ADD_RESTAURANT = `${this.COMMON_URL}/new`;
	private UPDATE_RESTAURANT = `${this.COMMON_URL}/`;
	private REMOVE_RESTAURANT_TABLE = `${this.COMMON_URL}/table`;

	public readonly restaurantsChanged = new Subject<void>();

	public getRestaurantInfo(restaurantId: string | null): Observable<RestaurantInfo> {
		return this.http.get<RestaurantInfo>(this.GET_RESTAURANT_INFO + restaurantId, { context: publicRequest() });
	}

	public getRestaurantShortInfo(restaurantId: string | null): Observable<RestaurantShortInfo> {
		return this.http.get<RestaurantShortInfo>(this.GET_RESTAURANT_SHORT_INFO + restaurantId, {
			context: publicRequest(),
		});
	}

	public getDeliveryTerms(restaurantId: string | null): Observable<DeliveryTerms> {
		return this.http.get<DeliveryTerms>(this.GET_DELIVERY_TERMS + restaurantId, { context: publicRequest() });
	}

	public getTable(seatsNr: number | null, restaurantId: string | null): Observable<Table> {
		return this.http.get<Table>(this.GET_TABLE + '?seats=' + seatsNr + '&restaurantId=' + restaurantId, {
			context: actionRequest(),
		});
	}

	public getAllTables(restaurantId: string | null): Observable<number[]> {
		return this.http.get<number[]>(this.GET_ALL_TABLES + restaurantId);
	}

	public getRestaurant(restaurantId: string | null): Observable<Restaurant> {
		return this.http.get<Restaurant>(this.GET_RESTAURANT + restaurantId);
	}

	public getAllRestaurants(): Observable<RestaurantShortInfo[]> {
		return this.http.get<RestaurantShortInfo[]>(this.GET_ALL_RESTAURANTS, { context: publicRequest() });
	}

	public addRestaurant(restaurant: Restaurant): Observable<void> {
		return this.http.post<void>(this.ADD_RESTAURANT, restaurant);
	}

	public updateRestaurant(restaurant: Restaurant, restaurantId: string | null): Observable<void> {
		return this.http.put<void>(this.UPDATE_RESTAURANT + restaurantId, restaurant);
	}

	public removeRestaurantTable(restaurantId: string | null, tableId: number): Observable<void> {
		return this.http.delete<void>(
			this.REMOVE_RESTAURANT_TABLE + '?tableId=' + tableId + '&restaurantId=' + restaurantId,
		);
	}
}
