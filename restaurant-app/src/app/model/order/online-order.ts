import { Address } from '../address';
import { PaymentMethod } from '../payment-method';
import { Order } from './order';

export interface OnlineOrder {
	restaurantId: string | null;
	name: string;
	surname: string;
	email: string;
	phoneNr: string;
	address: Address;
	floor: number | '' | null;
	paymentMethod: PaymentMethod;
	orders: Order[];
}
