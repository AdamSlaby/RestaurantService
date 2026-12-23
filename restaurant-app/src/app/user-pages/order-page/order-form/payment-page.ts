/** The payment providers whose pages the order form may open, each with its subdomains (sandbox and production). */
const PROVIDER_DOMAINS = ['paypal.com', 'payu.com'];

/** Whether `link` is an HTTPS page of PayPal or PayU, so a wrong or tampered link never sends a customer elsewhere. */
export function isPaymentProviderPage(link: string): boolean {
	let url: URL;

	try {
		url = new URL(link);
	} catch {
		return false;
	}

	return (
		url.protocol === 'https:' &&
		url.username === '' &&
		PROVIDER_DOMAINS.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`))
	);
}
