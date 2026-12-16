import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { CHART_LABELS, ChartName } from '../../model/chart/chart-name';
import { ChartOptions } from '../../model/chart/chart-options';
import { ChartType } from '../../model/chart/chart-type';

@Component({
	selector: 'app-statistics-page',
	templateUrl: './statistics-page.component.html',
	styleUrls: ['./statistics-page.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	standalone: false,
})
export class StatisticsPageComponent implements OnInit {
	chartOptions!: ChartOptions[];
	chartId: number = 0;
	charts = Object.values(ChartName);
	chartLabels = CHART_LABELS;

	constructor() {}

	ngOnInit(): void {
		this.chartOptions = [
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
	}
}
