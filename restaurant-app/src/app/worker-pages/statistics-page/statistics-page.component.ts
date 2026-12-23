import { Component } from '@angular/core';

import { TranslatePipe } from '@ngx-translate/core';

import { textOf } from '../../forms/filters';
import { CHART_LABELS, ChartName } from '../../model/chart/chart-name';
import { ChartOptions } from '../../model/chart/chart-options';
import { ChartType } from '../../model/chart/chart-type';
import { StatisticComponent } from '../statistic/statistic.component';

@Component({
	selector: 'app-statistics-page',
	templateUrl: './statistics-page.component.html',
	styleUrls: ['./statistics-page.component.scss'],
	imports: [TranslatePipe, StatisticComponent],
})
export class StatisticsPageComponent {
	protected chartId = 0;
	protected charts = Object.values(ChartName);
	protected chartLabels = CHART_LABELS;
	/** Each chart's options, in the order of the chart list. */
	protected readonly chartOptions: ChartOptions[] = [
		{
			defaultChartType: ChartType.PIE_CHART,
			periodOption: true,
			orderTypeOption: false,
			chartTypeOption: true,
		},
		{
			defaultChartType: ChartType.PIE_CHART,
			periodOption: true,
			orderTypeOption: false,
			chartTypeOption: true,
		},
		{
			defaultChartType: ChartType.VERTICAL_BAR_CHART,
			periodOption: true,
			orderTypeOption: false,
			chartTypeOption: true,
		},
		{
			defaultChartType: ChartType.AREA_CHART,
			periodOption: true,
			orderTypeOption: true,
			chartTypeOption: false,
		},
		{
			defaultChartType: ChartType.VERTICAL_BAR_CHART,
			periodOption: true,
			orderTypeOption: true,
			chartTypeOption: true,
		},
		{
			defaultChartType: ChartType.VERTICAL_BAR_CHART,
			periodOption: true,
			orderTypeOption: true,
			chartTypeOption: true,
		},
		{
			defaultChartType: ChartType.VERTICAL_BAR_CHART,
			periodOption: true,
			orderTypeOption: true,
			chartTypeOption: false,
		},
		{
			defaultChartType: ChartType.VERTICAL_BAR_CHART,
			periodOption: true,
			orderTypeOption: true,
			chartTypeOption: true,
		},
	];

	protected chooseChart(event: Event): void {
		this.chartId = Number(textOf(event));
	}
}
