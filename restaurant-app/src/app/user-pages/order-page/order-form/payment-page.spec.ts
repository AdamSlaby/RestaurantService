import { isPaymentProviderPage } from './payment-page';

describe('isPaymentProviderPage', () => {
	const accepted = [
		'https://www.sandbox.paypal.com/checkoutnow?token=EC-42',
		'https://www.paypal.com/checkoutnow?token=EC-42',
		'https://secure.snd.payu.com/pay/?orderId=42',
		'https://merch-prod.snd.payu.com/pay/?orderId=42',
		'https://secure.payu.com/pay/?orderId=42',
	];

	accepted.forEach((link) => {
		it(`accepts ${link}`, () => {
			const result = isPaymentProviderPage(link);

			expect(result).toBe(true);
		});
	});

	const refused = [
		'http://www.paypal.com/checkoutnow?token=EC-42',
		'https://paypal.com.evil.example/checkoutnow',
		'https://evilpaypal.com/checkoutnow',
		'https://www.paypal.com@evil.example/checkoutnow',
		'https://user@www.paypal.com/checkoutnow',
		'javascript:alert(1)',
		'/pay/success?id=42',
		'not a link',
	];

	refused.forEach((link) => {
		it(`refuses ${link}`, () => {
			const result = isPaymentProviderPage(link);

			expect(result).toBe(false);
		});
	});
});
