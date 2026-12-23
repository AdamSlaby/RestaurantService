export enum PaymentMethod {
	CASH = 'CASH',
	CARD = 'CARD',
	PAYPAL = 'PAYPAL',
	PAYU = 'PAYU',
}

/** The text key of each payment method. */
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
	[PaymentMethod.CASH]: 'shared.paymentMethod.cash',
	[PaymentMethod.CARD]: 'shared.paymentMethod.card',
	[PaymentMethod.PAYPAL]: 'shared.paymentMethod.paypal',
	[PaymentMethod.PAYU]: 'shared.paymentMethod.payu',
};
