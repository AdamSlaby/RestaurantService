import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aDeliveryTerms } from '../../../../testing/builders/delivery-terms';
import { aDishOrderView } from '../../../../testing/builders/dish-order-view';
import { aRestaurantShortInfo } from '../../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../../testing/builders/server-error';
import { FakeBackend } from '../../../../testing/fake-backend';
import { FakePageNavigation } from '../../../../testing/fake-page-navigation';
import { Queries } from '../../../../testing/queries';
import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';
import { asInstance, fieldOf, keysOf } from '../../../../testing/typed';
import { ReservedOrder } from '../../../model/order/reserved-order';

type User = ReturnType<typeof userEvent.setup>;

const RESERVE = '/order/reserve';
const RESERVED: ReservedOrder = { orderId: 42, secret: '6a0d9c1e-2f47-4b8a-8d15-3e7b9c0a4f62' };
const ZUREK = aDishOrderView({ id: 1, name: 'Żurek', typeId: 1, price: 18.5 });

interface FormValues {
	firstName: string;
	surname: string;
	email: string;
	phone: string;
	city: string;
	street: string;
	houseNr: string;
	flatNr: string;
	postcode: string;
}

const VALID: FormValues = {
	firstName: 'Jan',
	surname: 'Kowalski',
	email: 'jan.kowalski@example.pl',
	phone: '123456789',
	city: 'Kraków',
	street: 'Floriańska',
	houseNr: '12',
	flatNr: '3',
	postcode: '31-019',
};

const LABELS: Record<keyof FormValues, string> = {
	firstName: 'Imię',
	surname: 'Nazwisko',
	email: 'E-mail',
	phone: 'Numer telefonu',
	city: 'Miasto:',
	street: 'Ulica:',
	houseNr: 'Numer domu:',
	flatNr: 'Numer mieszkania:',
	postcode: 'Kod pocztowy:',
};

/** Two portions of żurek in the basket (37 zł, over the minimum), then checkout to the form. */
async function openOrderFormWithABasket(user: User): Promise<{ backend: FakeBackend; navigation: FakePageNavigation }> {
	const { backend, navigation } = await renderApp('/order', {
		viewportWidth: 1200,
		replies: (replies) => {
			replies.on('GET', '/menu/dishes/list').reply(200, [ZUREK]);
			replies.on('GET', '/menu/type/').reply(200, []);
			replies.on('GET', '/restaurant/delivery-terms/1').reply(200, aDeliveryTerms());
		},
	});

	backend.on('POST', '/menu/meal/valid/1').reply(200, null);
	backend.on('GET', '/restaurant/short/1').reply(200, aRestaurantShortInfo({ restaurantId: 1, city: 'Kraków' }));
	await user.click(screen.getByRole('button', { name: 'Zwiększ ilość: Żurek' }));
	await user.click(screen.getByRole('button', { name: 'Zamów: Żurek' }));
	await backend.settled();
	await user.click(screen.getByRole('button', { name: 'Przejdź do kasy' }));
	await backend.settled();

	return { backend, navigation };
}

/** Fills every field with `values` (an empty value leaves the field empty). */
async function fillOrderForm(user: User, values: FormValues): Promise<void> {
	const fields = keysOf(values);

	for (const field of fields.filter((name) => name !== 'city' && values[name] !== '')) {
		await user.type(screen.getByLabelText(LABELS[field]), values[field]);
	}

	if (values.city !== '') {
		await user.selectOptions(screen.getByLabelText(LABELS.city), values.city);
	}
}

/** The field with this label, with its messages. */
function fieldGroup(label: string): Queries {
	return within(asInstance(screen.getByLabelText(label).parentElement, HTMLElement));
}

async function submitOrder(user: User, backend: FakeBackend): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Zamów i zapłać' }));
	await backend.settled();
}

const FIELD_NAMES: Record<keyof FormValues, string> = {
	firstName: 'first name',
	surname: 'surname',
	email: 'email',
	phone: 'phone number',
	city: 'city',
	street: 'street',
	houseNr: 'house number',
	flatNr: 'flat number',
	postcode: 'postcode',
};

interface Rule {
	field: keyof FormValues;
	problem: string;
	value: string;
	message: string;
}

const RULES: Rule[] = [
	{ field: 'firstName', problem: 'missing', value: '', message: 'Imię jest wymagane' },
	{ field: 'firstName', problem: 'too short', value: 'A', message: 'Imię jest nieprawidłowe' },
	{
		field: 'firstName',
		problem: 'longer than 32 characters',
		value: 'a'.repeat(33),
		message: 'Imię jest za długie. Może mieć maksymalnie 32 znaki',
	},
	{ field: 'surname', problem: 'missing', value: '', message: 'Nazwisko jest wymagane' },
	{ field: 'surname', problem: 'too short', value: 'K', message: 'Nazwisko jest nieprawidłowe' },
	{
		field: 'surname',
		problem: 'longer than 32 characters',
		value: 'b'.repeat(33),
		message: 'Nazwisko jest za długie. Może mieć maksymalnie 32 znaki',
	},
	{ field: 'email', problem: 'missing', value: '', message: 'Email jest wymagany' },
	{ field: 'email', problem: 'without a domain', value: 'jan@', message: 'Email jest nieprawidłowy' },
	{ field: 'phone', problem: 'missing', value: '', message: 'Numer telefonu jest wymagany' },
	{ field: 'phone', problem: 'too short', value: '12345', message: 'Numer telefonu jest nieprawidłowy' },
	{ field: 'city', problem: 'not chosen', value: '', message: 'Miasto jest wymagane' },
	{ field: 'street', problem: 'missing', value: '', message: 'Nazwa ulicy jest wymagana' },
	{ field: 'street', problem: 'too short', value: 'Fl', message: 'Nazwa ulicy jest nieprawidłowa' },
	{ field: 'houseNr', problem: 'missing', value: '', message: 'Numer domu jest wymagany' },
	{ field: 'houseNr', problem: '0', value: '0', message: 'Numer domu jest nieprawidłowy' },
	{ field: 'flatNr', problem: 'missing', value: '', message: 'Numer mieszkania jest wymagany' },
	{ field: 'flatNr', problem: '0', value: '0', message: 'Numer mieszkania jest nieprawidłowy' },
	{ field: 'postcode', problem: 'missing', value: '', message: 'Kod pocztowy jest wymagany' },
	{ field: 'postcode', problem: 'without the dash', value: '31019', message: 'Kod pocztowy jest nieprawidłowy' },
];

const FLOOR = 'Piętro (opcjonalne):';

/** The backend's field names, with the label of the field that shows each one's message. */
const BACKEND_FIELDS: [string, string][] = [
	['name', LABELS.firstName],
	['surname', LABELS.surname],
	['email', LABELS.email],
	['phoneNr', LABELS.phone],
	['floor', FLOOR],
	['address.city', LABELS.city],
	['address.street', LABELS.street],
	['address.houseNr', LABELS.houseNr],
	['address.flatNr', LABELS.flatNr],
	['address.postcode', LABELS.postcode],
];

describe('Order form', () => {
	afterEach(() => expectNoUnansweredRequests());

	RULES.forEach((rule) => {
		it(`shows a message and sends nothing when the ${FIELD_NAMES[rule.field]} is ${rule.problem}`, async () => {
			const user = userEvent.setup();
			const { backend } = await openOrderFormWithABasket(user);

			await fillOrderForm(user, { ...VALID, [rule.field]: rule.value });
			await submitOrder(user, backend);

			expect(screen.queryByText(rule.message)).toBeInTheDocument();
			expect(backend.requests('POST', RESERVE)).toEqual([]);
		});
	});

	it("offers only the restaurant's own city for delivery", async () => {
		const user = userEvent.setup();

		await openOrderFormWithABasket(user);

		const options = within(screen.getByLabelText(LABELS.city))
			.getAllByRole('option')
			.map((option) => option.textContent?.trim());

		expect(options).toEqual(['Wybierz miasto', 'Kraków']);
	});

	it('names the city list after its label', async () => {
		const user = userEvent.setup();

		await openOrderFormWithABasket(user);

		expect(screen.queryByRole('combobox', { name: 'Miasto:' })).toBeInTheDocument();
	});

	it('chooses PayPal as the payment method until the customer picks another', async () => {
		const user = userEvent.setup();

		await openOrderFormWithABasket(user);

		const checked = screen.getAllByRole('radio').filter((radio) => asInstance(radio, HTMLInputElement).checked);

		expect(checked.map((radio) => radio.getAttribute('id'))).toEqual(['paypal']);
	});

	it('sends the customer, the delivery address, the payment method and the basket to the backend', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);

		await fillOrderForm(user, VALID);
		await user.click(screen.getByRole('radio', { name: 'Gotówka' }));
		await submitOrder(user, backend);

		expect(backend.requests('POST', RESERVE).map((request) => request.body)).toEqual([
			{
				name: 'Jan',
				surname: 'Kowalski',
				email: 'jan.kowalski@example.pl',
				phoneNr: '123456789',
				floor: null,
				paymentMethod: 'CASH',
				restaurantId: '1',
				address: { city: 'Kraków', street: 'Floriańska', houseNr: '12', flatNr: '3', postcode: '31-019' },
				orders: [{ dishId: 1, name: 'Żurek', amount: 2, price: 37 }],
			},
		]);
	});

	it('sends the floor as a number when the customer gives one', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);

		await fillOrderForm(user, VALID);
		await user.type(screen.getByLabelText('Piętro (opcjonalne):'), '2');
		await user.click(screen.getByRole('radio', { name: 'Karta' }));
		await submitOrder(user, backend);

		const floors = backend.requests('POST', RESERVE).map((request) => fieldOf(request.body, 'floor'));

		expect(floors).toEqual([2]);
	});

	it('opens the PayPal page the backend links to for the reserved order', async () => {
		const user = userEvent.setup();
		const { backend, navigation } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);
		backend.on('POST', '/order/pay/paypal/42').reply(200, 'https://www.sandbox.paypal.com/checkoutnow?token=EC-42');

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(navigation.pageLoads).toEqual([
			{ method: 'assign', url: 'https://www.sandbox.paypal.com/checkoutnow?token=EC-42' },
		]);
		expect(backend.requests('POST', '/order/pay/paypal/42').map((request) => request.body)).toEqual([
			{ secret: RESERVED.secret },
		]);
	});

	it('opens the PayU page the backend links to for the reserved order', async () => {
		const user = userEvent.setup();
		const { backend, navigation } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);
		backend.on('POST', '/order/pay/payu/42').reply(200, 'https://secure.snd.payu.com/pay/?orderId=42');

		await fillOrderForm(user, VALID);
		await user.click(screen.getByRole('radio', { name: 'PayU' }));
		await submitOrder(user, backend);

		expect(navigation.pageLoads).toEqual([
			{ method: 'assign', url: 'https://secure.snd.payu.com/pay/?orderId=42' },
		]);
		expect(backend.requests('POST', '/order/pay/payu/42').map((request) => request.body)).toEqual([
			{ secret: RESERVED.secret },
		]);
	});

	it('opens no page and says why when the backend links to a page of another site', async () => {
		const user = userEvent.setup();
		const { backend, navigation } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);
		backend
			.on('POST', '/order/pay/paypal/42')
			.reply(200, 'https://paypal.com.evil.example/checkoutnow?token=EC-42');

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(navigation.pageLoads).toEqual([]);
		expect(screen.queryByText('Nie udało się przejść do płatności. Spróbuj ponownie.')).toBeInTheDocument();
	});

	it('thanks the customer with the order number after an order paid in cash is accepted', async () => {
		const user = userEvent.setup();
		const { backend, navigation } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);

		await fillOrderForm(user, VALID);
		await user.click(screen.getByRole('radio', { name: 'Gotówka' }));
		await submitOrder(user, backend);

		expect(screen.queryByText('Dziękujemy! Zamówienie nr 42 zostało przyjęte.')).toBeInTheDocument();
		expect(navigation.pageLoads).toEqual([]);
	});

	it('empties the basket and clears the form without error messages after an order paid by card is accepted', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);

		await fillOrderForm(user, VALID);
		await user.click(screen.getByRole('radio', { name: 'Karta' }));
		await submitOrder(user, backend);

		expect(screen.queryByText('Koszyk jest pusty')).toBeInTheDocument();
		expect(screen.getByLabelText(LABELS.firstName)).toHaveValue('');
		expect(screen.queryByText('Imię jest wymagane')).not.toBeInTheDocument();
	});

	it("shows the backend's message next to the field it rejects", async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(400, { email: 'errors.email.tooLong' });

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(screen.queryByText('Podany email jest za długi')).toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it("shows the backend's messages next to the phone number and the address fields", async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(400, {
			phoneNr: 'errors.phone.invalid',
			'address.city': 'errors.address.cityInvalid',
			'address.street': 'errors.address.streetInvalid',
		});

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(screen.queryByText('Podany numer telefonu jest nieprawidłowy')).toBeInTheDocument();
		expect(screen.queryByText('Nazwa miasta jest nieprawidłowa')).toBeInTheDocument();
		expect(screen.queryByText('Nazwa ulicy jest nieprawidłowa')).toBeInTheDocument();
	});

	it("shows the backend's message about the order as a whole", async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(400, { orders: 'test.restaurantClosed' });

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(screen.queryByText('Restauracja nie przyjmuje teraz zamówień')).toBeInTheDocument();
	});

	it('names the sold-out dish of a refused order', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(400, { 'orders[0].dishId': 'errors.dish.soldOut' });

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(screen.queryByText('Żurek: Danie skończyło się. Proszę wybrać inny posiłek')).toBeInTheDocument();
	});

	it("shows the payment provider's message when the payment page cannot be obtained", async () => {
		const user = userEvent.setup();
		const { backend, navigation } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);
		backend.on('POST', '/order/pay/paypal/42').reply(400, { paypal: 'errors.payment.paypalFailed' });

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(screen.queryByText('Nie udało się połączyć z PayPal')).toBeInTheDocument();
		expect(navigation.pageLoads).toEqual([]);
	});

	it('shows a general payment message when the backend refuses the payment page without a reason', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);
		backend.on('POST', '/order/pay/payu/42').reply(400, null);

		await fillOrderForm(user, VALID);
		await user.click(screen.getByRole('radio', { name: 'PayU' }));
		await submitOrder(user, backend);

		expect(screen.queryByText('Nie udało się przejść do płatności. Spróbuj ponownie.')).toBeInTheDocument();
	});

	it('shows only the general message, not the payment message, when the payment page fails because of the server', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(200, RESERVED);
		backend.on('POST', '/order/pay/payu/42').reply(500, null);

		await fillOrderForm(user, VALID);
		await user.click(screen.getByRole('radio', { name: 'PayU' }));
		await submitOrder(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Nie udało się przejść do płatności. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it("shows only the general message, not the form's error summary, when the server fails", async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(500, aServerError());

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('shows the general message when the server fails without an error body', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(502, null);

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(screen.getByRole('alert')).toHaveTextContent('Nie udało się zapisać zmian. Spróbuj ponownie.');
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('keeps a surname longer than allowed whole instead of cutting it', async () => {
		const user = userEvent.setup();

		await openOrderFormWithABasket(user);

		await user.type(screen.getByLabelText(LABELS.surname), 'b'.repeat(33));

		expect(screen.getByLabelText(LABELS.surname)).toHaveValue('b'.repeat(33));
	});

	it('marks every field but the floor as required', async () => {
		const user = userEvent.setup();

		await openOrderFormWithABasket(user);

		const required = [...Object.values(LABELS), FLOOR].map((label) =>
			screen.getByLabelText(label).hasAttribute('required'),
		);

		expect(required).toEqual([true, true, true, true, true, true, true, true, true, false]);
	});

	it('shows the required-street message once an emptied street is left', async () => {
		const user = userEvent.setup();

		await openOrderFormWithABasket(user);

		await user.type(screen.getByLabelText(LABELS.street), 'F');
		await user.clear(screen.getByLabelText(LABELS.street));
		await user.tab();

		expect(fieldGroup(LABELS.street).queryByText('Nazwa ulicy jest wymagana')).toBeInTheDocument();
	});

	it('shows no message while the emptied street still has the focus', async () => {
		const user = userEvent.setup();

		await openOrderFormWithABasket(user);

		await user.type(screen.getByLabelText(LABELS.street), 'F');
		await user.clear(screen.getByLabelText(LABELS.street));

		expect(screen.queryByText('Nazwa ulicy jest wymagana')).not.toBeInTheDocument();
	});

	it("shows the form's error summary once an emptied field is left", async () => {
		const user = userEvent.setup();

		await openOrderFormWithABasket(user);

		await user.type(screen.getByLabelText(LABELS.street), 'F');
		await user.clear(screen.getByLabelText(LABELS.street));
		await user.tab();

		expect(screen.queryByText('Formularz zawiera błędy')).toBeInTheDocument();
	});

	it('puts the focus on the first field with an error when the form is sent empty', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		await submitOrder(user, backend);

		expect(screen.getByLabelText(LABELS.firstName)).toHaveFocus();
	});

	it('puts the focus on the postcode when it is the only field with an error', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		await fillOrderForm(user, { ...VALID, postcode: '31019' });
		await submitOrder(user, backend);

		expect(screen.getByLabelText(LABELS.postcode)).toHaveFocus();
	});

	it('disables the order button while the order is being sent', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);
		const answer = backend.on('POST', RESERVE).replyLater(200, RESERVED);

		await fillOrderForm(user, VALID);
		await user.click(screen.getByRole('radio', { name: 'Karta' }));
		await submitOrder(user, backend);

		expect(screen.getByRole('button', { name: 'Zamów i zapłać' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	BACKEND_FIELDS.forEach(([backendField, label]) => {
		it(`shows the backend's message about ${backendField} under its field`, async () => {
			const user = userEvent.setup();
			const { backend } = await openOrderFormWithABasket(user);

			backend.on('POST', RESERVE).reply(400, { [backendField]: 'test.fieldRejected' });

			await fillOrderForm(user, VALID);
			await submitOrder(user, backend);

			expect(fieldGroup(label).queryByText('Pole odrzucone przez serwer')).toBeInTheDocument();
		});
	});

	it("shows the backend's message about a field the form does not have under the order button", async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(400, { restaurantId: 'test.noRestaurant' });

		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		expect(screen.queryByText('Restauracja nie istnieje')).toBeInTheDocument();
	});

	it("drops the backend's message and the error summary once the rejected field is changed", async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(400, { email: 'errors.email.tooLong' });
		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		await user.type(screen.getByLabelText(LABELS.email), 'x');

		expect(screen.queryByText('Podany email jest za długi')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});

	it('sends nothing again and puts the focus on the rejected field until it is changed', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(400, { email: 'errors.email.tooLong' });
		await fillOrderForm(user, VALID);
		await submitOrder(user, backend);

		await submitOrder(user, backend);

		expect(backend.requests('POST', RESERVE)).toHaveLength(1);
		expect(screen.getByLabelText(LABELS.email)).toHaveFocus();
	});

	it('leaves no earlier backend message or error summary once a corrected order is accepted', async () => {
		const user = userEvent.setup();
		const { backend } = await openOrderFormWithABasket(user);

		backend.on('POST', RESERVE).reply(400, { email: 'errors.email.tooLong' });
		await fillOrderForm(user, VALID);
		await user.click(screen.getByRole('radio', { name: 'Karta' }));
		await submitOrder(user, backend);
		backend.on('POST', RESERVE).reply(200, RESERVED);

		await user.clear(screen.getByLabelText(LABELS.email));
		await user.type(screen.getByLabelText(LABELS.email), 'jan@example.pl');
		await submitOrder(user, backend);

		expect(screen.queryByText('Dziękujemy! Zamówienie nr 42 zostało przyjęte.')).toBeInTheDocument();
		expect(screen.queryByText('Podany email jest za długi')).not.toBeInTheDocument();
		expect(screen.queryByText('Formularz zawiera błędy')).not.toBeInTheDocument();
	});
});
