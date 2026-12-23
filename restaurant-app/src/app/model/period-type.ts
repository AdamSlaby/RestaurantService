export enum PeriodType {
	DAY = 'DAY',
	MONTH = 'MONTH',
	YEAR = 'YEAR',
}

/** The text key of each statistics period. */
export const PERIOD_TYPE_LABELS: Record<PeriodType, string> = {
	[PeriodType.DAY]: 'shared.periodType.day',
	[PeriodType.MONTH]: 'shared.periodType.month',
	[PeriodType.YEAR]: 'shared.periodType.year',
};
