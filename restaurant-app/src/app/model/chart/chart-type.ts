export enum ChartType {
	PIE_CHART = 'PIE_CHART',
	VERTICAL_BAR_CHART = 'VERTICAL_BAR_CHART',
	AREA_CHART = 'AREA_CHART',
	GROUPED_VERTICAL_BAR_CHART = 'GROUPED_VERTICAL_BAR_CHART',
}

/** The text key of each chart type. */
export const CHART_TYPE_LABELS: Record<ChartType, string> = {
	[ChartType.PIE_CHART]: 'shared.chartType.pie',
	[ChartType.VERTICAL_BAR_CHART]: 'shared.chartType.verticalBar',
	[ChartType.AREA_CHART]: 'shared.chartType.area',
	[ChartType.GROUPED_VERTICAL_BAR_CHART]: 'shared.chartType.groupedVerticalBar',
};
