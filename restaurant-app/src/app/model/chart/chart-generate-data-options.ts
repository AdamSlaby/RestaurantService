import { OrderType } from '../order-type';
import { PeriodType } from '../period-type';
import { ChartType } from './chart-type';

export interface ChartGenerateDataOptions {
	periodType: PeriodType;
	/** The day of a day's chart. */
	day: Temporal.PlainDate | null;
	/** The month's number or the year. */
	period: string | null;
	/** The year of a chosen month, whose number `period` holds. */
	monthYear: number;
	chartType: ChartType;
	orderType: OrderType;
}
