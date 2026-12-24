import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { publicRequest } from '../interceptor/public-request';
import { errorsShownByPage, loadRequest } from '../interceptor/request-kind';
import { OrderType } from '../model/order-type';
import { ActiveOrder } from '../model/order/active-order';
import { OnlineOrder } from '../model/order/online-order';
import { OrderFilters } from '../model/order/order-filters';
import { OrderListView } from '../model/order/order-list-view';
import { OrdersInfo } from '../model/order/orders-info';
import { ReservedOrder } from '../model/order/reserved-order';
import { RestaurantOrder } from '../model/order/restaurant-order';
import { API_URL } from './api-url';

@Service()
export class OrderService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/order`;
	private GET_ORDER_LIST = `${this.COMMON_URL}/list`;
	private GET_ORDER_INFO = `${this.COMMON_URL}/info/`;
	private GET_ACTIVE_ORDERS = `${this.COMMON_URL}/active`;
	private ADD_RESTAURANT_ORDER = `${this.COMMON_URL}/restaurant`;
	private RESERVE_ORDER = `${this.COMMON_URL}/reserve`;
	private UPDATE_RESTAURANT_ORDER = `${this.COMMON_URL}/restaurant/update/`;
	private COMPLETE_RESTAURANT_ORDER = `${this.COMMON_URL}/restaurant/`;
	private COMPLETE_ONLINE_ORDER = `${this.COMMON_URL}/online/`;

	public getOrderList(filters: OrderFilters): Observable<OrderListView> {
		return this.http.post<OrderListView>(this.GET_ORDER_LIST, filters, { context: loadRequest() });
	}

	public getOrderInfo(orderId: number, type: OrderType): Observable<OrdersInfo> {
		return this.http.get<OrdersInfo>(this.GET_ORDER_INFO + orderId + '?type=' + type);
	}

	public getActiveOrders(restaurantId: string | null): Observable<ActiveOrder[]> {
		const path = restaurantId ? this.GET_ACTIVE_ORDERS + '?rId=' + restaurantId : this.GET_ACTIVE_ORDERS;

		return this.http.get<ActiveOrder[]>(path);
	}

	public addRestaurantOrder(order: RestaurantOrder): Observable<void> {
		return this.http.post<void>(this.ADD_RESTAURANT_ORDER, order);
	}

	public reserveOrder(order: OnlineOrder): Observable<ReservedOrder> {
		return this.http.post<ReservedOrder>(this.RESERVE_ORDER, order, { context: publicRequest() });
	}

	public updateRestaurantOrder(orderId: number, order: RestaurantOrder): Observable<void> {
		return this.http.patch<void>(this.UPDATE_RESTAURANT_ORDER + orderId, order);
	}

	public completeRestaurantOrder(orderId: number): Observable<void> {
		return this.http.patch<void>(this.COMPLETE_RESTAURANT_ORDER + orderId, orderId, {
			context: errorsShownByPage(),
		});
	}

	public completeOnlineOrder(orderId: number): Observable<void> {
		return this.http.patch<void>(this.COMPLETE_ONLINE_ORDER + orderId, orderId, { context: errorsShownByPage() });
	}
}
