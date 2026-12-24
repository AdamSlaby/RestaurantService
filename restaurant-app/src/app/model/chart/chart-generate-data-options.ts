import { OrderType } from '../order-type';
import { PeriodType } from '../period-type';
import { ChartType } from './chart-type';

export interface ChartGenerateDataOptions {
	periodType: PeriodType;
	period: string | null;
	/** The year of a chosen month, whose number `period` holds. */
	monthYear: number;
	chartType: ChartType;
	orderType: OrderType;
}
