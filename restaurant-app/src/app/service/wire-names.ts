import { ChartName } from '../model/chart/chart-name';
import { OrderType } from '../model/order-type';
import { PaymentMethod } from '../model/payment-method';
import { PeriodType } from '../model/period-type';
import { Season } from '../model/season';

/** The names the backend uses for an enum's values, and back. */
export interface WireNames<T extends string> {
	toWire(value: T): string;
	fromWire(name: string): T;
}

function wireNames<T extends string>(values: readonly T[], names: Record<T, string>): WireNames<T> {
	const byName = new Map(values.map((value): [string, T] => [names[value], value]));

	return {
		toWire: (value): string => names[value],
		fromWire: (name): T => {
			const value = byName.get(name);

			if (value === undefined) {
				throw new Error(`Unknown name from the backend: ${name}`);
			}

			return value;
		},
	};
}

/* The backend still sends and expects these enums by their Polish labels; the app keeps stable values and converts here. */

export const PAYMENT_METHOD_WIRE = wireNames(Object.values(PaymentMethod), {
	[PaymentMethod.CASH]: 'Gotówka',
	[PaymentMethod.CARD]: 'Karta',
	[PaymentMethod.PAYPAL]: 'PayPal',
	[PaymentMethod.PAYU]: 'PayU',
});

export const ORDER_TYPE_WIRE = wireNames(Object.values(OrderType), {
	[OrderType.ONLINE]: 'Online',
	[OrderType.RESTAURANT]: 'W restauracji',
	[OrderType.ALL]: 'Wszystkie',
});

export const PERIOD_TYPE_WIRE = wireNames(Object.values(PeriodType), {
	[PeriodType.DAY]: 'Dzień',
	[PeriodType.MONTH]: 'Miesiąc',
	[PeriodType.YEAR]: 'Rok',
});

export const CHART_NAME_WIRE = wireNames(Object.values(ChartName), {
	[ChartName.COMPARE_ORDERS_AMOUNT]: 'Liczba zamówień online w stosunku do liczby zamówień na miejscu',
	[ChartName.COMPARE_ORDERS_INCOME]: 'Przychód z zamówień online w stosunku do liczby zamówień na miejscu',
	[ChartName.ORDERS_AMOUNT_USING_DIFFERENT_PAYMENT_METHODS]: 'Liczba zamówień z użyciem różnych metod płatności',
	[ChartName.ORDERS_AMOUNT_IN_DIFFERENT_HOURS]: 'Liczba zamówień w zależności od godziny',
	[ChartName.SOLD_DISH_AMOUNT]: 'Liczba sprzedanych poszczególnych potraw',
	[ChartName.SOLD_DISH_INCOME]: 'Zrobek ze sprzedanych poszczególnych potraw',
	[ChartName.AVERAGE_COMPLETION_ORDER_TIME_DEPENDS_ON_DISHES_AMOUNT]:
		'Średni czas realizacji zamówienia w zależności od ilości dań',
	[ChartName.ORDERS_AMOUNT_CONSIDERING_DISHES_AMOUNT_IN_EACH]: 'Ilość zamówień pod względem potraw w zamówienia',
});

export const SEASON_WIRE = wireNames(Object.values(Season), {
	[Season.WINTER]: 'Zima',
	[Season.SPRING]: 'Wiosna',
	[Season.SUMMER]: 'Lato',
	[Season.AUTUMN]: 'Jesień',
});
