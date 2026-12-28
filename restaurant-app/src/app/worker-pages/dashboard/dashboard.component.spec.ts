import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { aServerError } from '../../../testing/builders/server-error';
import { aSession } from '../../../testing/builders/session';
import { answerDashboard } from '../../../testing/dashboard';
import { FakeBackend } from '../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';

const ACTIVE_ORDERS = [
	{ id: 12, orderType: 'ONLINE', orderDate: '2026-07-14T17:30:00Z', dishesInfo: [{ name: 'Żurek', amount: 2 }] },
	{
		id: 13,
		orderType: 'RESTAURANT',
		orderDate: '2026-07-14T17:45:00Z',
		dishesInfo: [{ name: 'Rosół', amount: 1 }],
	},
];

async function openManagerDashboard(): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/dashboard', {
		session: aSession({ role: 'manager', restaurantId: '1' }),
		replies: (replies) => {
			answerDashboard(replies, '1');
			replies.on('GET', '/order/active?rId=1').reply(200, ACTIVE_ORDERS);
		},
	});

	return backend;
}

describe('Dashboard', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('asks for the figures of all restaurants when an admin sees all restaurants', async () => {
		const { backend } = await renderApp('/admin/dashboard', {
			session: aSession({ role: 'admin', restaurantId: 'null' }),
			replies: (replies) => answerDashboard(replies, 'null'),
		});

		expect(
			['/order/active', '/order/statistic/income', '/order/statistic/hours'].map(
				(path) => backend.requests('GET', path).length,
			),
		).toEqual([1, 1, 1]);
	});

	it("shows an active order's time in Warsaw time, read from the backend's UTC time", async () => {
		await renderApp('/admin/dashboard', {
			session: aSession({ role: 'manager', restaurantId: '1' }),
			replies: (replies) => {
				answerDashboard(replies, '1');
				replies.on('GET', '/order/active?rId=1').reply(200, [
					{
						id: 12,
						orderType: 'ONLINE',
						orderDate: '2026-07-14T17:30:00Z',
						dishesInfo: [{ name: 'Żurek', amount: 2 }],
					},
				]);
			},
		});

		const row = within(screen.getByRole('row', { name: /Żurek/ }));

		expect(row.getAllByRole('cell').map((cell) => cell.textContent?.trim())).toContain('19:30');
	});

	it('names each refresh button after the figure it updates', async () => {
		await openManagerDashboard();

		const buttons = [
			'Zaktualizuj: Dzisiejszy dochód',
			'Zaktualizuj: Obsłużone zamówienia',
			'Zaktualizuj: Wydane potrawy',
			'Zaktualizuj: Aktywne zamówienia',
		].map((name) => screen.queryByRole('button', { name }));

		expect(buttons).not.toContain(null);
	});

	const REFRESHED_FIGURES: [string, string][] = [
		['Zaktualizuj: Dzisiejszy dochód', '/order/statistic/income?rId=1'],
		['Zaktualizuj: Obsłużone zamówienia', '/order/statistic/orders?rId=1'],
		['Zaktualizuj: Wydane potrawy', '/order/statistic/meals?rId=1'],
		['Zaktualizuj: Aktywne zamówienia', '/order/statistic/active?rId=1'],
	];

	REFRESHED_FIGURES.forEach(([button, path]) => {
		it(`asks for the figure again with "${button}"`, async () => {
			const user = userEvent.setup();
			const backend = await openManagerDashboard();

			await user.click(screen.getByRole('button', { name: button }));
			await backend.settled();

			expect(backend.requests('GET', path).length).toBe(2);
		});
	});

	it("names each active order's completion button with the order's id", async () => {
		await openManagerDashboard();

		const buttons = ['Zrealizuj zamówienie 12', 'Zrealizuj zamówienie 13'].map((name) =>
			screen.queryByRole('button', { name }),
		);

		expect(buttons).not.toContain(null);
	});

	it('asks whether to complete the chosen order', async () => {
		const user = userEvent.setup();

		await openManagerDashboard();

		await user.click(screen.getByRole('button', { name: 'Zrealizuj zamówienie 13' }));

		expect(await screen.findByRole('dialog', { name: 'Czy zrealizować zamówienie 13?' })).toBeInTheDocument();
	});

	it('takes a completed online order off the list and closes the dialog', async () => {
		const user = userEvent.setup();
		const backend = await openManagerDashboard();

		backend.on('PATCH', '/order/online/12').reply(200, null);

		await user.click(screen.getByRole('button', { name: 'Zrealizuj zamówienie 12' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		const listed = ['Zrealizuj zamówienie 12', 'Zrealizuj zamówienie 13'].filter(
			(name) => screen.queryByRole('button', { name }) !== null,
		);

		expect(listed).toEqual(['Zrealizuj zamówienie 13']);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it("shows the backend's reason in the dialog when it refuses to complete the order", async () => {
		const user = userEvent.setup();
		const backend = await openManagerDashboard();

		backend.on('PATCH', '/order/restaurant/13').reply(400, { orderId: 'test.orderCompleted' });

		await user.click(screen.getByRole('button', { name: 'Zrealizuj zamówienie 13' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
			'Zamówienie zostało już zrealizowane',
		);
	});

	it('disables Tak while an order is being completed', async () => {
		const user = userEvent.setup();
		const backend = await openManagerDashboard();
		const answer = backend.on('PATCH', '/order/online/12').replyLater(200, null);

		await user.click(screen.getByRole('button', { name: 'Zrealizuj zamówienie 12' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it('enables Tak again after a failed completion', async () => {
		const user = userEvent.setup();
		const backend = await openManagerDashboard();

		backend.on('PATCH', '/order/online/12').reply(500, null);

		await user.click(screen.getByRole('button', { name: 'Zrealizuj zamówienie 12' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeEnabled();
	});

	it("shows its own message in the dialog, not the server's or the general one, when the server fails to complete the order", async () => {
		const user = userEvent.setup();
		const backend = await openManagerDashboard();

		backend.on('PATCH', '/order/online/12').reply(500, aServerError());

		await user.click(screen.getByRole('button', { name: 'Zrealizuj zamówienie 12' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
			'Nie udało się zrealizować zamówienia.',
		);
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it('says there are no active orders once the last one is completed', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/dashboard', {
			session: aSession({ role: 'manager', restaurantId: '1' }),
			replies: (replies) => {
				answerDashboard(replies, '1');
				replies.on('GET', '/order/active?rId=1').reply(200, [ACTIVE_ORDERS[0]]);
				replies.on('PATCH', '/order/online/12').reply(200, null);
			},
		});

		const before = screen.queryByText('Brak aktywnych zamówień');

		await user.click(screen.getByRole('button', { name: 'Zrealizuj zamówienie 12' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(before).toBeNull();
		expect(screen.queryByText('Brak aktywnych zamówień')).toBeInTheDocument();
	});
});
