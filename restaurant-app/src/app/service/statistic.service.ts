import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';

import { Observable } from 'rxjs';

import { loadRequest } from '../interceptor/request-kind';
import { Chart } from '../model/chart/chart';
import { GenerateChartOptions } from '../model/chart/generate-chart-options';
import { API_URL } from './api-url';
import { CHART_NAME_WIRE, ORDER_TYPE_WIRE, PERIOD_TYPE_WIRE } from './wire-names';

@Service()
export class StatisticService {
	private http = inject(HttpClient);

	private COMMON_URL = `${API_URL}/order/statistic`;
	private GET_TODAY_INCOME = `${this.COMMON_URL}/income`;
	private GET_TODAY_DELIVERED_ORDERS_AMOUNT = `${this.COMMON_URL}/orders`;
	private GET_TODAY_DELIVERED_MEALS_AMOUNT = `${this.COMMON_URL}/meals`;
	private GET_ACTIVE_ORDERS_AMOUNT = `${this.COMMON_URL}/active`;
	private GET_ORDER_AMOUNT_FROM_HOURS = `${this.COMMON_URL}/hours`;
	private GET_STATISTICS = `${this.COMMON_URL}/`;

	public getTodayIncome(restaurantId: string | null): Observable<number> {
		const path = restaurantId ? this.GET_TODAY_INCOME + '?rId=' + restaurantId : this.GET_TODAY_INCOME;

		return this.http.get<number>(path);
	}

	public getTodayDeliveredOrdersAmount(restaurantId: string | null): Observable<number> {
		const path = restaurantId
			? this.GET_TODAY_DELIVERED_ORDERS_AMOUNT + '?rId=' + restaurantId
			: this.GET_TODAY_DELIVERED_ORDERS_AMOUNT;

		return this.http.get<number>(path);
	}

	public getTodayDeliveredMealsAmount(restaurantId: string | null): Observable<number> {
		const path = restaurantId
			? this.GET_TODAY_DELIVERED_MEALS_AMOUNT + '?rId=' + restaurantId
			: this.GET_TODAY_DELIVERED_MEALS_AMOUNT;

		return this.http.get<number>(path);
	}

	public getActiveOrdersAmount(restaurantId: string | null): Observable<number> {
		const path = restaurantId
			? this.GET_ACTIVE_ORDERS_AMOUNT + '?rId=' + restaurantId
			: this.GET_ACTIVE_ORDERS_AMOUNT;

		return this.http.get<number>(path);
	}

	public getOrderAmountFromHours(restaurantId: string | null): Observable<Chart> {
		const path = restaurantId
			? this.GET_ORDER_AMOUNT_FROM_HOURS + '?rId=' + restaurantId
			: this.GET_ORDER_AMOUNT_FROM_HOURS;

		return this.http.get<Chart>(path);
	}

	public getStatistics(options: GenerateChartOptions): Observable<Chart> {
		const body = {
			...options,
			periodType: PERIOD_TYPE_WIRE.toWire(options.periodType),
			chartName: CHART_NAME_WIRE.toWire(options.chartName),
			orderType: ORDER_TYPE_WIRE.toWire(options.orderType),
		};

		return this.http.post<Chart>(this.GET_STATISTICS, body, { context: loadRequest() });
	}
}
