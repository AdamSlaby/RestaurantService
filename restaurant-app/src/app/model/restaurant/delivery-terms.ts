export interface DeliveryTerms {
	/** The fee added to every online order, in zł. */
	deliveryFee: number;
	/** The lowest price, delivery fee included, an online order is accepted at, in zł. */
	minimalDeliveryPrice: number;
}
