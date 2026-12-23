import { ChartName } from '../model/chart/chart-name';
import { OrderType } from '../model/order-type';
import { PaymentMethod } from '../model/payment-method';
import { PeriodType } from '../model/period-type';
import { Season } from '../model/season';
import {
	CHART_NAME_WIRE,
	ORDER_TYPE_WIRE,
	PAYMENT_METHOD_WIRE,
	PERIOD_TYPE_WIRE,
	SEASON_WIRE,
	WireNames,
} from './wire-names';

const TABLES: [string, WireNames<string>, string[]][] = [
	['payment methods', PAYMENT_METHOD_WIRE, Object.values(PaymentMethod)],
	['order types', ORDER_TYPE_WIRE, Object.values(OrderType)],
	['period types', PERIOD_TYPE_WIRE, Object.values(PeriodType)],
	['chart names', CHART_NAME_WIRE, Object.values(ChartName)],
	['seasons', SEASON_WIRE, Object.values(Season)],
];

describe('wire names', () => {
	TABLES.forEach(([description, wire, values]) => {
		it(`reads back every one of the ${description} it sends`, () => {
			const readBack = values.map((value) => wire.fromWire(wire.toWire(value)));

			expect(readBack).toEqual(values);
		});
	});

	it('sends a payment method by the name the backend expects', () => {
		const sent = PAYMENT_METHOD_WIRE.toWire(PaymentMethod.CASH);

		expect(sent).toBe('Gotówka');
	});

	it('refuses a name the backend does not use', () => {
		const read = (): PaymentMethod => PAYMENT_METHOD_WIRE.fromWire('Przelew');

		expect(read).toThrow('Unknown name from the backend: Przelew');
	});
});
