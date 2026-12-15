export enum ChartName {
  COMPARE_ORDERS_AMOUNT = 'Liczba zamówień online w stosunku do liczby zamówień na miejscu',
  COMPARE_ORDERS_INCOME = 'Przychód z zamówień online w stosunku do liczby zamówień na miejscu',
  ORDERS_AMOUNT_USING_DIFFERENT_PAYMENT_METHODS = 'Liczba zamówień z użyciem różnych metod płatności',
  ORDERS_AMOUNT_IN_DIFFERENT_HOURS = 'Liczba zamówień w zależności od godziny',
  SOLD_DISH_AMOUNT = 'Liczba sprzedanych poszczególnych potraw',
  SOLD_DISH_INCOME = 'Zrobek ze sprzedanych poszczególnych potraw',
  AVERAGE_COMPLETION_ORDER_TIME_DEPENDS_ON_DISHES_AMOUNT = 'Średni czas realizacji zamówienia w zależności od ilości dań',
  ORDERS_AMOUNT_CONSIDERING_DISHES_AMOUNT_IN_EACH = 'Ilość zamówień pod względem potraw w zamówienia',
}

/** Corrected names to show where the backend still expects the old wording as the chart's value. */
export const CHART_LABELS: Partial<Record<ChartName, string>> = {
  [ChartName.SOLD_DISH_INCOME]: 'Zarobek ze sprzedanych poszczególnych potraw',
  [ChartName.ORDERS_AMOUNT_CONSIDERING_DISHES_AMOUNT_IN_EACH]: 'Liczba zamówień pod względem liczby potraw w zamówieniu',
};
