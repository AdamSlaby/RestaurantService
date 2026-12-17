import { OrderType } from '../order-type';
import { PeriodType } from '../period-type';
import { ChartName } from './chart-name';

export interface GenerateChartOptions {
	periodType: PeriodType;
	period: string | null;
	placeId: string | null;
	chartName: ChartName;
	orderType: OrderType;
}
