import { NgFor } from '@angular/common';
import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { CHART_LABELS, ChartName } from '../../model/chart/chart-name';
import { ChartOptions } from '../../model/chart/chart-options';
import { ChartType } from '../../model/chart/chart-type';
import { StatisticComponent } from '../statistic/statistic.component';

@Component({
	selector: 'app-statistics-page',
	templateUrl: './statistics-page.component.html',
	styleUrls: ['./statistics-page.component.scss'],
	changeDetection: ChangeDetectionStrategy.Eager,
	imports: [ReactiveFormsModule, FormsModule, NgFor, StatisticComponent],
})
export class StatisticsPageComponent implements OnInit {
	chartOptions!: ChartOptions[];
	chartId = 0;
	charts = Object.values(ChartName);
	chartLabels = CHART_LABELS;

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
