import { computed, inject } from '@angular/core';

import { patchState, signalStore, withComputed, withHooks, withMethods, withState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, EMPTY, filter, pipe, switchMap, tap } from 'rxjs';

import { Chart } from '../../model/chart/chart';
import { ChartName } from '../../model/chart/chart-name';
import { ChartType } from '../../model/chart/chart-type';
import { GenerateChartOptions } from '../../model/chart/generate-chart-options';
import { OrderType } from '../../model/order-type';
import { PeriodType } from '../../model/period-type';
import { StatisticService } from '../../service/statistic.service';
import { SessionStore } from '../../store/session.store';
import { ErrorUtility } from '../../utility/error-utility';

/** The chart and the options it was asked for with, as applied by "Generuj" or by choosing a chart. */
export interface ChartChoice {
	chartName: ChartName;
	periodType: PeriodType;
	period: string | null;
	orderType: OrderType;
	chartType: ChartType;
}

interface StatisticState {
	/** Null until the first chart is asked for. */
	choice: ChartChoice | null;
	chart: Chart | null;
	errors: Map<string, string>;
}

/** One statistics chart: the options applied, the chart they load for the chosen restaurant, the backend's messages. */
export const StatisticStore = signalStore(
	withState<StatisticState>(() => ({ choice: null, chart: null, errors: new Map() })),
	withComputed(({ choice, chart }, session = inject(SessionStore)) => ({
		/** What the statistics request sends; any change asks again. Null before a chart is chosen and once the session ends. */
		request: computed((): GenerateChartOptions | null => {
			const chosen = choice();
			const restaurant = session.workerRestaurant();

			return chosen === null || restaurant === null
				? null
				: {
						periodType: chosen.periodType,
						period: chosen.period,
						placeId: restaurant.id,
						chartName: chosen.chartName,
						orderType: chosen.orderType,
					};
		}),
		/** The chart type drawn: the one applied with the options. */
		shownType: computed(() => choice()?.chartType ?? null),
		/** The values a bar or pie chart draws. */
		series: computed(() => chart()?.series ?? []),
	})),
	withMethods((store, statisticService = inject(StatisticService)) => ({
		_load: rxMethod<GenerateChartOptions | null>(
			pipe(
				filter((request) => request !== null),
				tap(() => patchState(store, { errors: new Map<string, string>() })),
				switchMap((request) =>
					statisticService.getStatistics(request).pipe(
						tap((chart) => patchState(store, { chart })),
						catchError((error: unknown) => {
							patchState(store, { chart: null, errors: ErrorUtility.fieldErrors(error) });

							return EMPTY;
						}),
					),
				),
			),
		),
		/** Asks for a chart with these options; the chart shown so far stays until the answer. */
		generate(choice: ChartChoice): void {
			patchState(store, { choice });
		},
	})),
	withHooks({
		onInit(store): void {
			store._load(store.request);
		},
	}),
);
