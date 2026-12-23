import { Address } from '../address';
import { Good } from './good';

export interface Invoice {
	nr: string;
	restaurantId: string | number | null;
	date: Date | null;
	sellerName: string;
	buyerName: string;
	sellerAddress: Address;
	buyerAddress: Address;
	sellerNip: string;
	buyerNip: string;
	completionDate: Date | null;
	price: number;
	goods: Good[];
}
