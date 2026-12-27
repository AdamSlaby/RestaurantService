import { TaxType } from './tax-type';

export interface TaxRate {
	type: TaxType;
	/** The part of the net price, 0.23 for 23 %. */
	rate: number;
}
