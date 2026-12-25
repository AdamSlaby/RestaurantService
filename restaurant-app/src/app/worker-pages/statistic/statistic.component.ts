import { AfterViewInit, Component, computed, OnDestroy, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';

import { NgbCalendar, NgbDateAdapter, NgbInputDatepicker } from '@ng-bootstrap/ng-bootstrap';
import { TranslatePipe } from '@ngx-translate/core';
import { LegendPosition, BarChartModule, LineChartModule, PieChartModule } from '@swimlane/ngx-charts';

import { NgbPlainDateAdapter } from '../../adapter/datepicker-adapter';
import { FormFieldSelectDirective } from '../../directive/form-field-select.directive';
import { axisNumbers } from '../../i18n/axis-numbers';
import { translatedText } from '../../i18n/translated-text';
import { ChartGenerateDataOptions } from '../../model/chart/chart-generate-data-options';
import { ChartName } from '../../model/chart/chart-name';
import { CHART_TYPE_LABELS, ChartType } from '../../model/chart/chart-type';
import { ORDER_TYPE_LABELS, OrderType } from '../../model/order-type';
import { PAYMENT_METHOD_LABELS } from '../../model/payment-method';
import { PERIOD_TYPE_LABELS, PeriodType } from '../../model/period-type';
import { MonthPipe } from '../../pipe/month.pipe';
import { CalendarToggleComponent } from '../../shared/calendar-toggle/calendar-toggle.component';
import { StatisticStore } from './statistic.store';

/** A month with its year as the backend reads it: `2026-03`. */
function yearMonth(year: number, month: string): string {
	return `${year}-${String(month).padStart(2, '0')}`;
}

@Component({
	selector: 'app-statistic',
	templateUrl: './statistic.component.html',
	providers: [StatisticStore, { provide: NgbDateAdapter, useClass: NgbPlainDateAdapter }],
	imports: [
		TranslatePipe,
		CalendarToggleComponent,
		FormField,
		FormsModule,
		FormFieldSelectDirective,
		NgbInputDatepicker,
		BarChartModule,
		LineChartModule,
		PieChartModule,
		MonthPipe,
	],
})
export class StatisticComponent implements AfterViewInit, OnDestroy {
	protected readonly store = inject(StatisticStore);

	public readonly chartName = input.required<ChartName>();
	public readonly periodOption = input.required<boolean>();
	public readonly chartTypeOption = input.required<boolean>();
	public readonly orderTypeOption = input.required<boolean>();
	public readonly defaultChartType = input.required<ChartType>();

	private readonly today = inject(NgbCalendar).getToday();
	/** The options as chosen in the fields, applied by "Generuj" or by choosing another chart. */
	protected readonly options = form(
		signal<ChartGenerateDataOptions>({
			periodType: PeriodType.DAY,
			day: Temporal.PlainDate.from(this.today),
			period: null,
			monthYear: this.today.year,
			chartType: ChartType.VERTICAL_BAR_CHART,
			orderType: OrderType.ALL,
		}),
	);
	protected readonly axisNumbers = axisNumbers();
	/** The chart's size; its width follows the chart's box. */
	protected readonly view = signal<[number, number]>([0, 400]);
	protected monthArr = Array.from({ length: 12 }, (_, i) => i + 1);
	protected yearArr = Array.from({ length: 10 }, (_, i) => this.today.year - i);
	protected periodType = PeriodType;
	protected readonly periodTypeLabels = PERIOD_TYPE_LABELS;
	protected readonly chartTypeLabels = CHART_TYPE_LABELS;
	protected readonly orderTypeLabels = ORDER_TYPE_LABELS;
	private readonly shownTypeText = translatedText(() => {
		const type = this.store.shownType();

		return type ? CHART_TYPE_LABELS[type] : '';
	});
	private readonly chartTitle = translatedText(() => this.store.chart()?.name ?? '');
	/** The chart's accessible name: its type and its title. */
	protected readonly figureLabel = translatedText('statistics.chart.figure', () => ({
		type: this.shownTypeText(),
		name: this.chartTitle(),
	}));
	/** The texts of the order types and payment methods, which the backend sends by their constant names. */
	private readonly seriesTexts = new Map(
		Object.entries({ ...ORDER_TYPE_LABELS, ...PAYMENT_METHOD_LABELS }).map(([name, key]) => [
			name,
			translatedText(key),
		]),
	);
	/** The loaded chart with its title and its values named in the current language. */
	protected readonly shownChart = computed(() => {
		const chart = this.store.chart();

		return (
			chart && {
				...chart,
				name: this.chartTitle(),
				series: chart.series.map(({ name, value }) => ({
					name: this.seriesTexts.get(name)?.() ?? name,
					value,
				})),
			}
		);
	});
	protected chartType = ChartType;
	protected position = LegendPosition;
	private observer?: ResizeObserver;
	/** Every chart type but the grouped bars, which only the charts that need them use by default. */
	protected chartTypes = Object.values(ChartType).slice(0, -1);
	protected orderTypes = Object.values(OrderType);

	constructor() {
		this.applyDefaultChartType();
		this.generateChosenChart();
	}

	public ngAfterViewInit(): void {
		const chart = document.getElementById('chart');

		this.view.set([chart?.getBoundingClientRect().width ?? 0, 400]);
		this.observer = new ResizeObserver((entries) => {
			this.view.set([entries[0].contentRect.width, 400]);
		});

		if (chart) {
			this.observer.observe(chart);
		}
	}

	public ngOnDestroy(): void {
		this.observer?.disconnect();
	}

	protected periodChanged(): void {
		this.options.day().value.set(null);
		this.options.period().value.set(null);
	}

	protected generateChart(): void {
		const { periodType, orderType, chartType } = this.options().value();

		this.store.generate({
			chartName: this.chartName(),
			periodType,
			period: this.chosenPeriod(),
			orderType: this.orderTypeOption() ? orderType : OrderType.ALL,
			chartType,
		});
	}

	/** The period as the backend reads it: `2026-03-01`, `2026-03` or `2026`; null while none is chosen. */
	private chosenPeriod(): string | null {
		const { periodType, day, period, monthYear } = this.options().value();

		if (periodType === PeriodType.DAY) {
			return day && String(day);
		}

		return periodType === PeriodType.MONTH && period ? yearMonth(monthYear, period) : period;
	}

	private applyDefaultChartType(): void {
		effect(() => {
			const chartType = this.defaultChartType();

			untracked(() => this.options.chartType().value.set(chartType));
		});
	}

	private generateChosenChart(): void {
		effect(() => {
			this.chartName();
			untracked(() => this.generateChart());
		});
	}
}
