import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';
import { chooseTwoPeopleOn15DecemberAt17, hoursPath, TODAY } from '../../../../testing/reservation-steps';

describe('Reservation date step', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('shows no calendar before the number of people is chosen', async () => {
		await renderApp('/reservation', { today: TODAY });

		expect(screen.queryByRole('heading', { name: 'Zarezerwuj stolik już dzisiaj' })).toBeInTheDocument();
		expect(screen.queryAllByRole('gridcell')).toEqual([]);
	});

	it('lets the customer pick days from tomorrow on', async () => {
		const user = userEvent.setup({ pointerEventsCheck: 0 });
		const { backend } = await renderApp('/reservation', { today: TODAY });

		backend.on('GET', hoursPath(11, 2)).reply(200, []);

		await user.click(screen.getByRole('button', { name: '2' }));
		await user.click(screen.getByRole('gridcell', { name: 'czwartek, 10 grudnia 2026' }));
		await user.click(screen.getByRole('gridcell', { name: 'piątek, 11 grudnia 2026' }));
		await backend.settled();

		expect(backend.requests('GET', hoursPath(10, 2))).toEqual([]);
		expect(backend.requests('GET', hoursPath(11, 2)).length).toBe(1);
	});

	it('asks for the hours available to the chosen number of people', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/reservation', { today: TODAY });

		backend.on('GET', hoursPath(15, 4)).reply(200, []);

		await user.click(screen.getByRole('button', { name: '4' }));
		await user.click(screen.getByRole('gridcell', { name: 'wtorek, 15 grudnia 2026' }));
		await backend.settled();

		expect(backend.requests('GET', hoursPath(15, 4)).length).toBe(1);
	});

	it('asks for the hours available to a group chosen from the group-size list', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/reservation', { today: TODAY });

		backend.on('GET', hoursPath(15, 12)).reply(200, []);

		await user.selectOptions(
			screen.getByRole('combobox', { name: 'Grupa osób' }),
			screen.getByRole('option', { name: '12' }),
		);
		await user.click(screen.getByRole('gridcell', { name: 'wtorek, 15 grudnia 2026' }));
		await backend.settled();

		expect(backend.requests('GET', hoursPath(15, 12)).length).toBe(1);
	});

	it("shows each available hour as the restaurant's time the backend sends", async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/reservation', { today: TODAY });

		backend.on('GET', hoursPath(15, 2)).reply(200, [{ hour: '2026-12-15T17:00:00', tables: [3] }]);

		await user.click(screen.getByRole('button', { name: '2' }));
		await user.click(screen.getByRole('gridcell', { name: 'wtorek, 15 grudnia 2026' }));
		await backend.settled();

		expect(screen.queryByRole('button', { name: '17:00' })).toBeInTheDocument();
	});

	it('takes the customer to their details with the chosen day, hour and number of people', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/reservation', { today: TODAY });

		await chooseTwoPeopleOn15DecemberAt17(user, backend);

		expect(screen.queryByRole('heading', { name: 'Podaj swoje dane' })).toBeInTheDocument();
		expect(screen.queryByText('wtorek, 15 grudnia 2026')).toBeInTheDocument();
		expect(screen.queryByText('17:00')).toBeInTheDocument();
		expect(screen.queryByText('2')).toBeInTheDocument();
	});

	it("shows the hours of the day picked last, not an earlier day's answer that arrives after them", async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/reservation', { today: TODAY });
		const first = backend
			.on('GET', hoursPath(15, 2))
			.replyLater(200, [{ hour: '2026-12-15T17:00:00', tables: [3] }]);

		backend.on('GET', hoursPath(16, 2)).reply(200, [{ hour: '2026-12-16T19:00:00', tables: [4] }]);

		await user.click(screen.getByRole('button', { name: '2' }));
		await user.click(screen.getByRole('gridcell', { name: 'wtorek, 15 grudnia 2026' }));
		await user.click(screen.getByRole('gridcell', { name: 'środa, 16 grudnia 2026' }));
		await backend.settled();
		first.release();
		await backend.settled();

		const hours = ['17:00', '19:00'].filter((name) => screen.queryByRole('button', { name }) !== null);

		expect(hours).toEqual(['19:00']);
	});

	it('shows the group chosen before when the customer comes back from the customer step', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/reservation', { today: TODAY });

		backend.on('GET', hoursPath(15, 12)).reply(200, [{ hour: '2026-12-15T17:00:00', tables: [3, 4] }]);
		await user.selectOptions(
			screen.getByRole('combobox', { name: 'Grupa osób' }),
			screen.getByRole('option', { name: '12' }),
		);
		await user.click(screen.getByRole('gridcell', { name: 'wtorek, 15 grudnia 2026' }));
		await backend.settled();
		await user.click(screen.getByRole('button', { name: '17:00' }));
		await backend.settled();

		await user.click(screen.getByRole('link', { name: /Wróć/ }));
		await backend.settled();

		expect(screen.getByRole('option', { name: '12', selected: true })).toBeInTheDocument();
		expect(screen.queryAllByRole('button', { pressed: true })).toEqual([]);
	});

	it('names the group-size list after its label', async () => {
		await renderApp('/reservation', { today: TODAY });

		expect(screen.queryByRole('combobox', { name: 'Grupa osób' })).toBeInTheDocument();
	});

	it('offers every number of people from one to 29, each once', async () => {
		await renderApp('/reservation', { today: TODAY });

		const buttons = screen.getAllByRole('button', { name: /^\d+$/ });
		const options = screen.getAllByRole('option', { name: /^\d+$/ });
		const numbers = [...buttons, ...options].map((choice) => Number(choice.textContent));

		expect(numbers).toEqual(Array.from({ length: 29 }, (_, i) => i + 1));
	});

	it('marks only the chosen number of people as pressed', async () => {
		const user = userEvent.setup();

		await renderApp('/reservation', { today: TODAY });

		await user.click(screen.getByRole('button', { name: '2' }));

		const pressed = screen.getAllByRole('button', { pressed: true }).map((button) => button.textContent?.trim());

		expect(pressed).toEqual(['2']);
	});

	it('shows the chosen day again when the customer comes back from the customer step', async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/reservation', { today: TODAY });

		await chooseTwoPeopleOn15DecemberAt17(user, backend);

		await user.click(screen.getByRole('link', { name: /Wróć/ }));
		await backend.settled();

		expect(screen.getByRole('gridcell', { selected: true })).toHaveAccessibleName('wtorek, 15 grudnia 2026');
	});
});
