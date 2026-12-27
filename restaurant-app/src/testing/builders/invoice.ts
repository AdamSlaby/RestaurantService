import { InvoiceShortInfo } from '../../app/model/invoice/invoice-short-info';
import { InvoiceView } from '../../app/model/invoice/invoice-view';
import { TaxRate } from '../../app/model/invoice/tax-rate';

/** A row of the invoice list as `POST /supply/invoice/list` sends it: the date as the backend's `LocalDate` string. */
export type InvoiceShortInfoReply = Omit<InvoiceShortInfo, 'date'> & { date: string };

/** A good on an invoice as the backend sends it: without the ingredient's name, which comes from the ingredient map. */
export interface GoodViewReply {
	id: number;
	ingredientId: number;
	quantity: number;
	unitId: number;
	unitNetPrice: number;
	discount: number;
	netPrice: number;
	taxType: 'A' | 'B' | 'C' | 'D' | 'E' | null;
	taxPrice: number;
	taxDifferent: boolean;
}

/** An invoice as `GET /supply/invoice/?nr=` returns it, with dates as the backend's `LocalDate` strings. */
export type InvoiceViewReply = Omit<InvoiceView, 'date' | 'completionDate' | 'goods'> & {
	date: string;
	completionDate: string;
	goods: GoodViewReply[];
};

/** The rates as `GET /supply/invoice/tax-types` sends them. */
export function theTaxRates(): TaxRate[] {
	return [
		{ type: 'A', rate: 0.23 },
		{ type: 'B', rate: 0.08 },
		{ type: 'C', rate: 0.05 },
		{ type: 'D', rate: 0 },
		{ type: 'E', rate: 0 },
	];
}

export function anInvoiceShortInfo(overrides: Partial<InvoiceShortInfoReply> = {}): InvoiceShortInfoReply {
	return {
		nr: 'FV/12/2026',
		date: '2026-12-14',
		sellerName: 'Hurtownia Smak',
		price: 61.5,
		...overrides,
	};
}

export function aGood(overrides: Partial<GoodViewReply> = {}): GoodViewReply {
	return {
		id: 1,
		ingredientId: 1,
		quantity: 10,
		unitId: 1,
		unitNetPrice: 3,
		discount: 0,
		netPrice: 30,
		taxType: 'C',
		taxPrice: 1.5,
		taxDifferent: false,
		...overrides,
	};
}

export function anInvoice(overrides: Partial<InvoiceViewReply> = {}): InvoiceViewReply {
	return {
		nr: 'FV/12/2026',
		restaurantId: 1,
		restaurantInfo: { restaurantId: 1, city: 'Kraków', street: 'Floriańska' },
		date: '2026-12-14',
		sellerName: 'Hurtownia Smak',
		buyerName: 'Restauracja Floriańska',
		sellerAddress: { city: 'Wieliczka', street: 'Długa', houseNr: '5', flatNr: '2', postcode: '32-020' },
		buyerAddress: { city: 'Kraków', street: 'Floriańska', houseNr: '10', flatNr: '1', postcode: '31-019' },
		sellerNip: '1234563218',
		buyerNip: '5260250274',
		completionDate: '2026-12-15',
		price: 61.5,
		goods: [aGood()],
		...overrides,
	};
}
