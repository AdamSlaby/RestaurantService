import {
	AfterViewInit,
	ChangeDetectorRef,
	Component,
	Input,
	NgZone,
	OnDestroy,
	OnInit,
	ChangeDetectionStrategy,
	inject,
	input,
} from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';

import { NgbCalendar, NgbDateAdapter, NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap';
import { LegendPosition, BarChartModule, LineChartModule, PieChartModule } from '@swimlane/ngx-charts';

import { GenerateChartOptions } from 'src/app/model/chart/generate-chart-options';
import { StatisticService } from 'src/app/service/statistic.service';

import { NgbDateToStringAdapter } from '../../adapter/datepicker-string-adapter';
import { Chart } from '../../model/chart/chart';
import { ChartGenerateDataOptions } from '../../model/chart/chart-generate-data-options';
import { ChartName } from '../../model/chart/chart-name';
import { ChartType } from '../../model/chart/chart-type';
import { OrderType } from '../../model/order-type';
import { PeriodType } from '../../model/period-type';
import { MonthPipe } from '../../pipe/month.pipe';
import { SessionService } from '../../service/session.service';
import { DateUtility } from '../../utility/date-utility';
import { ErrorUtility } from '../../utility/error-utility';

@Component({
	selector: 'app-statistic',
	templateUrl: './statistic.component.html',
	styleUrls: ['./statistic.component.scss'],
	providers: [{ provide: NgbDateAdapter, useClass: NgbDateToStringAdapter }],
	changeDetection: ChangeDetectionStrategy.Eager,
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
export class StatisticComponent implements OnInit, AfterViewInit, OnDestroy {
	private session = inject(SessionService);
	private zone = inject(NgZone);
	private cd = inject(ChangeDetectorRef);
	private statisticService = inject(StatisticService);

	@Input() set chartName(value: ChartName) {
		this._chartName = value;
		this.generateChart(this._chartName);
	}

	readonly periodOption = input.required<boolean>();
	readonly chartTypeOption = input.required<boolean>();
	readonly orderTypeOption = input.required<boolean>();

	@Input() set defaultChartType(value: ChartType) {
		if (value !== null) {
			this.chartOptionsValues.chartType = value;
			this.selectedChartType = value;
		}
	}

	chartOptionsValues: ChartGenerateDataOptions = {
		periodType: PeriodType.DAY,
		period: null,
		chartType: ChartType.VERTICAL_BAR_CHART,
		orderType: OrderType.ALL,
	};
	view!: [number, number];
	monthArr = Array.from({ length: 12 }, (_, i) => i + 1);
	yearArr = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);
	periodType = PeriodType;
	chartType = ChartType;
	_chartName!: ChartName;
	position = LegendPosition;
	errors: Map<string, string> = new Map<string, string>();
	observer?: ResizeObserver;
	selectedChartType!: ChartType;
	chartTypes!: ChartType[];
	orderTypes = Object.values(OrderType);
	chartData: Chart | null = null;

	constructor() {
		const calendar = inject(NgbCalendar);

		this.chartOptionsValues.period = DateUtility.mapNgbDateStructToDateString(calendar.getToday());
	}

	ngOnInit(): void {
		const types = Object.values(ChartType);
		const index = types.length - 1;

		types.splice(index, 1);
		this.chartTypes = types;
	}

	ngAfterViewInit() {
		this.view = [this.getElementWidth('chart'), 400];
		this.cd.detectChanges();
		this.observer = new ResizeObserver((entries) => {
			this.zone.run(() => {
				this.view = [entries[0].contentRect.width, 400];
				this.cd.detectChanges();
			});
		});

		const chart = document.getElementById('chart');

		if (chart) {
			this.observer.observe(chart);
		}
	}

	ngOnDestroy() {
		this.observer?.disconnect();
	}

	getElementWidth(id: string) {
		const element = document.getElementById(id);

		if (element) {
			return element.getBoundingClientRect().width;
		} else {
			return 0;
		}
	}

	periodChanged() {
		this.chartOptionsValues.period = null;
	}

	generateChart(chartName: ChartName) {
		this.errors.clear();
		this.selectedChartType = this.chartOptionsValues.chartType;

		const options: GenerateChartOptions = {
			periodType: this.chartOptionsValues.periodType,
			period: this.chartOptionsValues.period,
			placeId: this.session.chosenRestaurant(),
			chartName: chartName,
			orderType: this.orderTypeOption() ? this.chartOptionsValues.orderType : OrderType.ALL,
		};

		this.statisticService.getStatistics(options).subscribe(
			(data) => {
				this.chartData = data;
			},
			(error) => {
				this.chartData = null;
				this.errors = ErrorUtility.fieldErrors(error);
				console.error(error);
			},
		);
	}

	mapDataToBarOrPieChartData(data: Chart) {
		return data.series;
	}
}
