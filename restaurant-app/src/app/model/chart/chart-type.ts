export enum ChartType {
	PIE_CHART = 'PIE_CHART',
	VERTICAL_BAR_CHART = 'VERTICAL_BAR_CHART',
	AREA_CHART = 'AREA_CHART',
	GROUPED_VERTICAL_BAR_CHART = 'GROUPED_VERTICAL_BAR_CHART',
}

/** What the app shows for each chart type. */
export const CHART_TYPE_LABELS: Record<ChartType, string> = {
	[ChartType.PIE_CHART]: 'Wykres kołowy',
	[ChartType.VERTICAL_BAR_CHART]: 'Wykres kolumnowy',
	[ChartType.AREA_CHART]: 'Wykres liniowy',
	[ChartType.GROUPED_VERTICAL_BAR_CHART]: 'Wykres kolumnowy grupowy',
};
