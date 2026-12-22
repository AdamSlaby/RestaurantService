export enum PeriodType {
	DAY = 'DAY',
	MONTH = 'MONTH',
	YEAR = 'YEAR',
}

/** What the app shows for each statistics period. */
export const PERIOD_TYPE_LABELS: Record<PeriodType, string> = {
	[PeriodType.DAY]: 'Dzień',
	[PeriodType.MONTH]: 'Miesiąc',
	[PeriodType.YEAR]: 'Rok',
};
