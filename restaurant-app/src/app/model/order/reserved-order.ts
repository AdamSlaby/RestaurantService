export interface ReservedOrder {
	orderId: number;
	/** Known only to the customer who reserved the order; starting its payment requires it. */
	secret: string;
}
