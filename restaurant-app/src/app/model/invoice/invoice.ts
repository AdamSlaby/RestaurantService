import { Address } from '../address';
import { Good } from './good';

export interface Invoice {
	nr: string;
	restaurantId: string | number | null;
	date: Temporal.PlainDate | null;
	sellerName: string;
	buyerName: string;
	sellerAddress: Address;
	buyerAddress: Address;
	sellerNip: string;
	buyerNip: string;
	completionDate: Temporal.PlainDate | null;
	price: number;
	goods: Good[];
}
