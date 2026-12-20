import { AfterViewInit, Component, OnDestroy, effect, inject, input, signal, untracked } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { NgbCalendar, NgbDateAdapter, NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap';
import { LegendPosition, BarChartModule, LineChartModule, PieChartModule } from '@swimlane/ngx-charts';

import { NgbDateToStringAdapter } from '../../adapter/datepicker-string-adapter';
import { ChartGenerateDataOptions } from '../../model/chart/chart-generate-data-options';
import { ChartName } from '../../model/chart/chart-name';
import { ChartType } from '../../model/chart/chart-type';
import { OrderType } from '../../model/order-type';
import { PeriodType } from '../../model/period-type';
import { MonthPipe } from '../../pipe/month.pipe';
import { DateUtility } from '../../utility/date-utility';
import { StatisticStore } from './statistic.store';

@Component({
	selector: 'app-statistic',
	templateUrl: './statistic.component.html',
	styleUrls: ['./statistic.component.scss'],
	providers: [StatisticStore, { provide: NgbDateAdapter, useClass: NgbDateToStringAdapter }],
	imports: [
		ReactiveFormsModule,
		FormsModule,
		NgbInputDatepicker,
		BarChartModule,
		LineChartModule,
		PieChartModule,
		MonthPipe,
	],
})
export class StatisticComponent implements AfterViewInit, OnDestroy {
	protected readonly store = inject(StatisticStore);

	readonly chartName = input.required<ChartName>();
	readonly periodOption = input.required<boolean>();
	readonly chartTypeOption = input.required<boolean>();
	readonly orderTypeOption = input.required<boolean>();
	readonly defaultChartType = input.required<ChartType>();

	/** The options as chosen in the fields, applied by "Generuj" or by choosing another chart. */
	chartOptionsValues: ChartGenerateDataOptions = {
		periodType: PeriodType.DAY,
		period: DateUtility.mapNgbDateStructToDateString(inject(NgbCalendar).getToday()),
		chartType: ChartType.VERTICAL_BAR_CHART,
		orderType: OrderType.ALL,
	};
	/** The chart's size; its width follows the chart's box. */
	readonly view = signal<[number, number]>([0, 400]);
	monthArr = Array.from({ length: 12 }, (_, i) => i + 1);
	yearArr = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);
	periodType = PeriodType;
	chartType = ChartType;
	position = LegendPosition;
	observer?: ResizeObserver;
	/** Every chart type but the grouped bars, which only the charts that need them use by default. */
	chartTypes = Object.values(ChartType).slice(0, -1);
	orderTypes = Object.values(OrderType);

	constructor() {
		this.applyDefaultChartType();
		this.generateChosenChart();
	}

	ngAfterViewInit() {
		const chart = document.getElementById('chart');

		this.view.set([chart?.getBoundingClientRect().width ?? 0, 400]);
		this.observer = new ResizeObserver((entries) => {
			this.view.set([entries[0].contentRect.width, 400]);
		});

		if (chart) {
			this.observer.observe(chart);
		}
	}

	ngOnDestroy() {
		this.observer?.disconnect();
	}

	periodChanged() {
		this.chartOptionsValues.period = null;
	}

	generateChart() {
		this.store.generate({
			chartName: this.chartName(),
			periodType: this.chartOptionsValues.periodType,
			period: this.chartOptionsValues.period,
			orderType: this.orderTypeOption() ? this.chartOptionsValues.orderType : OrderType.ALL,
			chartType: this.chartOptionsValues.chartType,
		});
	}

	private applyDefaultChartType(): void {
		effect(() => {
			const chartType = this.defaultChartType();

			untracked(() => (this.chartOptionsValues.chartType = chartType));
		});
	}

	private generateChosenChart(): void {
		effect(() => {
			this.chartName();
			untracked(() => this.generateChart());
		});
	}
}
