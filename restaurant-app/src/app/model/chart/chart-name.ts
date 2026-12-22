export enum ChartName {
	COMPARE_ORDERS_AMOUNT = 'COMPARE_ORDERS_AMOUNT',
	COMPARE_ORDERS_INCOME = 'COMPARE_ORDERS_INCOME',
	ORDERS_AMOUNT_USING_DIFFERENT_PAYMENT_METHODS = 'ORDERS_AMOUNT_USING_DIFFERENT_PAYMENT_METHODS',
	ORDERS_AMOUNT_IN_DIFFERENT_HOURS = 'ORDERS_AMOUNT_IN_DIFFERENT_HOURS',
	SOLD_DISH_AMOUNT = 'SOLD_DISH_AMOUNT',
	SOLD_DISH_INCOME = 'SOLD_DISH_INCOME',
	AVERAGE_COMPLETION_ORDER_TIME_DEPENDS_ON_DISHES_AMOUNT = 'AVERAGE_COMPLETION_ORDER_TIME_DEPENDS_ON_DISHES_AMOUNT',
	ORDERS_AMOUNT_CONSIDERING_DISHES_AMOUNT_IN_EACH = 'ORDERS_AMOUNT_CONSIDERING_DISHES_AMOUNT_IN_EACH',
}

/** What the app shows for each chart; two read better than the names the backend still uses for them. */
export const CHART_LABELS: Record<ChartName, string> = {
	[ChartName.COMPARE_ORDERS_AMOUNT]: 'Liczba zamówień online w stosunku do liczby zamówień na miejscu',
	[ChartName.COMPARE_ORDERS_INCOME]: 'Przychód z zamówień online w stosunku do liczby zamówień na miejscu',
	[ChartName.ORDERS_AMOUNT_USING_DIFFERENT_PAYMENT_METHODS]: 'Liczba zamówień z użyciem różnych metod płatności',
	[ChartName.ORDERS_AMOUNT_IN_DIFFERENT_HOURS]: 'Liczba zamówień w zależności od godziny',
	[ChartName.SOLD_DISH_AMOUNT]: 'Liczba sprzedanych poszczególnych potraw',
	[ChartName.SOLD_DISH_INCOME]: 'Zarobek ze sprzedanych poszczególnych potraw',
	[ChartName.AVERAGE_COMPLETION_ORDER_TIME_DEPENDS_ON_DISHES_AMOUNT]:
		'Średni czas realizacji zamówienia w zależności od ilości dań',
	[ChartName.ORDERS_AMOUNT_CONSIDERING_DISHES_AMOUNT_IN_EACH]:
		'Liczba zamówień pod względem liczby potraw w zamówieniu',
};
