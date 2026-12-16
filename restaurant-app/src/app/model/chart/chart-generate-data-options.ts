import { OrderType } from '../order-type';
import { PeriodType } from '../period-type';
import { ChartType } from './chart-type';

export interface ChartGenerateDataOptions {
	periodType: PeriodType;
	period: any;
	chartType: ChartType;
	orderType: OrderType;
}
