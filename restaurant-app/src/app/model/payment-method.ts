export enum PaymentMethod {
	CASH = 'CASH',
	CARD = 'CARD',
	PAYPAL = 'PAYPAL',
	PAYU = 'PAYU',
}

/** What the app shows for each payment method. */
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
	[PaymentMethod.CASH]: 'Gotówka',
	[PaymentMethod.CARD]: 'Karta',
	[PaymentMethod.PAYPAL]: 'PayPal',
	[PaymentMethod.PAYU]: 'PayU',
};
