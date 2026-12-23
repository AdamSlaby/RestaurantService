import { Order } from './order';

/** A dish checked against the stock before it joins an order; the amount is null when none was typed. */
export interface DishCheck extends Omit<Order, 'amount'> {
	amount: number | null;
}
