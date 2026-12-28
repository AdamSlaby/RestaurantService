import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {
	aReservationInfo,
	aReservationShortInfo,
	ReservationShortInfoReply,
} from '../../../testing/builders/reservation';
import { aRestaurantShortInfo } from '../../../testing/builders/restaurant-short-info';
import { aServerError } from '../../../testing/builders/server-error';
import { aSession, StoredSession } from '../../../testing/builders/session';
import { FakeBackend } from '../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../testing/render-app';
import { asInstance } from '../../../testing/typed';
import { ADMIN_IN_KRAKOW, chooseGdansk, TWO_RESTAURANTS } from '../../../testing/worker-restaurant';

type User = ReturnType<typeof userEvent.setup>;

/** 15 December 2026 in Warsaw, New York and Auckland alike. */
const NOW = new Date('2026-12-15T08:00:00Z');
const ALL_RESTAURANTS_RESERVATIONS = '/restaurant/reservation/list?date=2026-12-15';
const TODAYS_RESERVATIONS = '/restaurant/reservation/list?date=2026-12-15&restaurant=1';
const GDANSK_RESERVATIONS = '/restaurant/reservation/list?date=2026-12-15&restaurant=2';
const PICKED_DAYS_RESERVATIONS = '/restaurant/reservation/list?date=2026-12-20&restaurant=1';
const MANAGER = aSession({ role: 'manager', restaurantId: '1' });

const STARTED = aReservationShortInfo({
	id: 7,
	tableIds: [1],
	fromHour: '2020-12-01T12:00:00',
	toHour: '2020-12-01T14:00:00',
});
const EVENING = aReservationShortInfo({ id: 8, tableIds: [3] });
const LATE = aReservationShortInfo({
	id: 9,
	tableIds: [4],
	fromHour: '2099-12-31T20:00:00',
	toHour: '2099-12-31T22:30:00',
});

async function openReservationsPage(
	reservations: ReservationShortInfoReply[] = [STARTED, EVENING, LATE],
	session: StoredSession = MANAGER,
	now = NOW,
): Promise<FakeBackend> {
	const { backend } = await renderApp('/admin/reservations', {
		session,
		now,
		replies: (replies) => {
			replies.on('GET', '/restaurant/').reply(200, [aRestaurantShortInfo()]);
			replies.on('GET', TODAYS_RESERVATIONS).reply(200, reservations);
		},
	});

	backend.on('GET', '/restaurant/reservation/info/8').reply(200, aReservationInfo());

	return backend;
}

function shownIds(): string[] {
	return screen.queryAllByRole('rowheader').map((cell) => cell.textContent?.trim() ?? '');
}

async function pickDay(user: User, backend: FakeBackend, day: string): Promise<void> {
	await user.tripleClick(screen.getByRole('textbox', { name: 'Dzień rezerwacji' }));
	await user.paste(day);
	await backend.settled();
}

async function viewDetails(user: User, backend: FakeBackend, id: number): Promise<void> {
	await user.click(screen.getByRole('button', { name: `Zobacz detale rezerwacji ${id}` }));
	await backend.settled();
}

function detail(label: string): string | undefined {
	return within(screen.getByRole('dialog'))
		.getByText(label)
		.nextElementSibling?.textContent?.replace(/\s+/g, ' ')
		.trim();
}

describe('Worker reservations page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it("asks for today's reservations as a calendar day when it opens", async () => {
		const backend = await openReservationsPage();

		expect(backend.requests('GET', TODAYS_RESERVATIONS).length).toBe(1);
	});

	it('names the day field and its calendar button', async () => {
		await openReservationsPage();

		expect(screen.queryByRole('textbox', { name: 'Dzień rezerwacji' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Wybierz dzień rezerwacji' })).toBeInTheDocument();
	});

	it("names each reservation's actions after the reservation", async () => {
		await openReservationsPage();

		expect(screen.queryByRole('button', { name: 'Zobacz detale rezerwacji 8' })).toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Usuń rezerwację 8' })).toBeInTheDocument();
	});

	it('names the details dialog after its title', async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		await viewDetails(user, backend, 8);

		expect(screen.queryByRole('dialog', { name: 'Detale rezerwacji' })).toBeInTheDocument();
	});

	it('names the removal dialog after its question', async () => {
		const user = userEvent.setup();

		await openReservationsPage();

		await user.click(screen.getByRole('button', { name: 'Usuń rezerwację 8' }));

		expect(
			screen.queryByRole('dialog', { name: 'Czy chcesz usunąć rezerwację o identyfikatorze 8?' }),
		).toBeInTheDocument();
	});

	it('lists the reservations with their tables and the wall-clock times the backend sends, in every timezone', async () => {
		await openReservationsPage();

		const rows = shownIds().map((id) => {
			const row = within(
				asInstance(screen.getByRole('rowheader', { name: id }).closest('tr'), HTMLTableRowElement),
			);

			return [
				id,
				...row
					.getAllByRole('cell')
					.slice(0, 3)
					.map((cell) => cell.textContent?.trim()),
			];
		});

		expect(rows).toEqual([
			['7', '1', '12:00', '14:00'],
			['8', '3', '19:00', '21:00'],
			['9', '4', '20:00', '22:30'],
		]);
	});

	it("asks for the picked day's reservations as a calendar day and names it in the heading, in every timezone", async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend.on('GET', PICKED_DAYS_RESERVATIONS).reply(200, [EVENING]);

		await pickDay(user, backend, '2026-12-20');

		expect(backend.requests('GET', PICKED_DAYS_RESERVATIONS).length).toBe(1);
		expect(screen.queryByRole('heading', { name: 'Lista rezerwacji z: 20 grudnia 2026' })).toBeInTheDocument();
		expect(shownIds()).toEqual(['8']);
	});

	it("shows the last picked day's reservations, not an earlier day's answer that arrives after them", async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();
		const earlier = backend.on('GET', PICKED_DAYS_RESERVATIONS).replyLater(200, [EVENING]);

		backend.on('GET', '/restaurant/reservation/list?date=2026-12-21&restaurant=1').reply(200, [LATE]);

		await pickDay(user, backend, '2026-12-20');
		await pickDay(user, backend, '2026-12-21');
		earlier.release();
		await backend.settled();

		expect(shownIds()).toEqual(['9']);
	});

	it('shows only the reservations of the typed table', async () => {
		const user = userEvent.setup();

		await openReservationsPage();

		await user.type(screen.getByPlaceholderText('Wpisz numer stolika'), '3');

		expect(shownIds()).toEqual(['8']);
	});

	it('shows only the reservation with the typed id', async () => {
		const user = userEvent.setup();

		await openReservationsPage();

		await user.type(screen.getByPlaceholderText('Wpisz identyfikator rezerwacji'), '9');

		expect(shownIds()).toEqual(['9']);
	});

	it('empties the id filter when a table is typed', async () => {
		const user = userEvent.setup();

		await openReservationsPage();

		await user.type(screen.getByPlaceholderText('Wpisz identyfikator rezerwacji'), '8');
		await user.type(screen.getByPlaceholderText('Wpisz numer stolika'), '4');

		expect(screen.getByPlaceholderText('Wpisz identyfikator rezerwacji')).not.toHaveValue();
		expect(shownIds()).toEqual(['9']);
	});

	it("shows the reservation's tables, times and customer in its details", async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		await viewDetails(user, backend, 8);

		expect(
			[
				'Numer stolika',
				'Rezerwacja od godziny:',
				'Rezerwacja do godziny:',
				'Imię i nazwisko klienta:',
				'Numer telefonu:',
				'Adres email:',
			].map(detail),
		).toEqual(['3', '19:00', '21:00', 'Anna Nowak', '12 345 67 89', 'anna.nowak@example.pl']);
	});

	it('offers removal only for reservations that have not started', async () => {
		await openReservationsPage();

		expect(screen.queryByRole('button', { name: 'Usuń rezerwację 7' })).not.toBeInTheDocument();
		expect(screen.queryByRole('button', { name: 'Usuń rezerwację 9' })).toBeInTheDocument();
	});

	it('removes a reservation after confirmation', async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend.on('DELETE', '/restaurant/reservation/8').reply(200, null);

		await user.click(screen.getByRole('button', { name: 'Usuń rezerwację 8' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(backend.requests('DELETE', '/restaurant/reservation/8').length).toBe(1);
		expect(shownIds()).toEqual(['7', '9']);
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
	});

	it('removes nothing when the removal is cancelled', async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		await user.click(screen.getByRole('button', { name: 'Usuń rezerwację 8' }));
		await user.click(screen.getByRole('button', { name: 'Anuluj' }));
		await backend.settled();

		expect(backend.requests('DELETE', '/restaurant/reservation/8')).toEqual([]);
		expect(shownIds()).toEqual(['7', '8', '9']);
	});

	it("shows the backend's message in the dialog when it refuses a removal", async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend
			.on('DELETE', '/restaurant/reservation/8')
			.reply(400, { reservationId: 'errors.reservation.notDeletable' });

		await user.click(screen.getByRole('button', { name: 'Usuń rezerwację 8' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(
			within(screen.getByRole('dialog')).queryByText('Rezerwacja nie może zostać usunięta.'),
		).toBeInTheDocument();
	});

	it('disables Tak while a reservation is being removed', async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();
		const answer = backend.on('DELETE', '/restaurant/reservation/8').replyLater(200, null);

		await user.click(screen.getByRole('button', { name: 'Usuń rezerwację 8' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeDisabled();
		answer.release();
		await backend.settled();
	});

	it('enables Tak again after a failed removal', async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend.on('DELETE', '/restaurant/reservation/8').reply(500, null);

		await user.click(screen.getByRole('button', { name: 'Usuń rezerwację 8' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(screen.getByRole('button', { name: 'Tak' })).toBeEnabled();
	});

	it("shows its own message in the dialog, not the server's or the general one, when the server fails the removal", async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend.on('DELETE', '/restaurant/reservation/8').reply(500, aServerError());

		await user.click(screen.getByRole('button', { name: 'Usuń rezerwację 8' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();

		expect(within(screen.getByRole('dialog')).getByRole('alert')).toHaveTextContent(
			'Nie udało się usunąć rezerwacji.',
		);
		expect(screen.queryByText('Nie udało się zapisać zmian. Spróbuj ponownie.')).not.toBeInTheDocument();
	});

	it('takes only the removed reservation out of the full list when it is removed while filtered', async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend.on('DELETE', '/restaurant/reservation/9').reply(200, null);
		await user.type(screen.getByPlaceholderText('Wpisz numer stolika'), '4');

		await user.click(screen.getByRole('button', { name: 'Usuń rezerwację 9' }));
		await user.click(screen.getByRole('button', { name: 'Tak' }));
		await backend.settled();
		await user.clear(screen.getByPlaceholderText('Wpisz numer stolika'));

		expect(shownIds()).toEqual(['7', '8']);
	});

	it('leaves the id filter empty when a removal is cancelled', async () => {
		const user = userEvent.setup();

		await openReservationsPage();

		await user.click(screen.getByRole('button', { name: 'Usuń rezerwację 8' }));
		await user.click(screen.getByRole('button', { name: 'Anuluj' }));

		expect(screen.getByPlaceholderText('Wpisz identyfikator rezerwacji')).not.toHaveValue();
		expect(shownIds()).toEqual(['7', '8', '9']);
	});

	it('applies the table filter to a newly picked day', async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend.on('GET', PICKED_DAYS_RESERVATIONS).reply(200, [EVENING, LATE]);
		await user.type(screen.getByPlaceholderText('Wpisz numer stolika'), '3');

		await pickDay(user, backend, '2026-12-20');

		expect(shownIds()).toEqual(['8']);
	});

	it('keeps the shown day, asks for nothing and throws nothing when the day field is emptied', async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend.on('GET', PICKED_DAYS_RESERVATIONS).reply(200, [EVENING]);
		await pickDay(user, backend, '2026-12-20');

		const errors = vi.spyOn(console, 'error').mockReturnValue(undefined);

		await user.clear(screen.getByRole('textbox', { name: 'Dzień rezerwacji' }));
		await backend.settled();

		expect(errors).not.toHaveBeenCalled();
		expect(screen.queryByRole('heading', { name: 'Lista rezerwacji z: 20 grudnia 2026' })).toBeInTheDocument();
		expect(backend.requests('GET', PICKED_DAYS_RESERVATIONS).length).toBe(1);
		expect(shownIds()).toEqual(['8']);
	});

	it("labels the reservation's id in its details as the reservation's", async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		await viewDetails(user, backend, 8);

		expect(detail('Identyfikator rezerwacji')).toBe('8');
	});

	it('lists the reservations of all restaurants with the restaurant of each when an admin sees all of them', async () => {
		const inKrakow = aReservationShortInfo({ id: 8, tableIds: [3], restaurant: TWO_RESTAURANTS[0] });
		const inGdansk = aReservationShortInfo({ id: 9, tableIds: [3], restaurant: TWO_RESTAURANTS[1] });

		await renderApp('/admin/reservations', {
			session: aSession({ role: 'admin', restaurantId: 'null' }),
			now: NOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('GET', ALL_RESTAURANTS_RESERVATIONS).reply(200, [inKrakow, inGdansk]);
			},
		});

		expect(screen.queryByRole('columnheader', { name: 'Restauracja' })).toBeInTheDocument();
		expect(
			screen
				.getAllByRole('rowheader')
				.map((id) => [id.textContent?.trim(), id.nextElementSibling?.textContent?.trim()]),
		).toEqual([
			['8', 'Kraków, ul. Floriańska'],
			['9', 'Gdańsk, ul. Długa'],
		]);
	});

	it('leaves the restaurant column out for a single restaurant', async () => {
		await openReservationsPage();

		expect(screen.queryByRole('columnheader', { name: 'Restauracja' })).not.toBeInTheDocument();
	});

	it("shows the backend's message above the list when a reservation's details cannot be loaded", async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend
			.on('GET', '/restaurant/reservation/info/8')
			.reply(404, { reservationId: 'errors.reservation.notFound' });

		await viewDetails(user, backend, 8);

		expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
		expect(screen.queryByText('Rezerwacja o podanym identyfikatorze nie istnieje')).toBeInTheDocument();
	});

	it("shows only its own message above the list when the server fails to load a reservation's details", async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage();

		backend.on('GET', '/restaurant/reservation/info/8').reply(500, aServerError());

		await viewDetails(user, backend, 8);

		const messages = screen.getAllByRole('alert').map((alert) => alert.textContent?.trim());

		expect(messages).toEqual(['Nie udało się wczytać detali rezerwacji.']);
	});

	it("opens on the restaurant's day when it is still yesterday in UTC", async () => {
		await openReservationsPage([EVENING], MANAGER, new Date('2026-12-14T23:30:00Z'));

		expect(shownIds()).toEqual(['8']);
	});

	it("offers to remove only the reservations not started yet on the restaurant's clock", async () => {
		const quarterAgo = aReservationShortInfo({ id: 5, fromHour: '2026-12-15T08:45:00' });
		const inAQuarter = aReservationShortInfo({ id: 6, fromHour: '2026-12-15T09:15:00' });

		await openReservationsPage([quarterAgo, inAQuarter]);

		expect([5, 6].map((id) => screen.queryByRole('button', { name: `Usuń rezerwację ${id}` }) !== null)).toEqual([
			false,
			true,
		]);
	});

	it('separates several tables with a comma and a space', async () => {
		await openReservationsPage([aReservationShortInfo({ tableIds: [1, 2] })]);

		expect(
			within(asInstance(screen.getByRole('rowheader', { name: '8' }).closest('tr'), HTMLTableRowElement))
				.getAllByRole('cell')[0]
				.textContent?.trim(),
		).toBe('1, 2');
	});

	it("asks for the day's reservations again for the restaurant an admin chooses", async () => {
		const user = userEvent.setup();
		const { backend } = await renderApp('/admin/reservations', {
			session: ADMIN_IN_KRAKOW,
			now: NOW,
			replies: (replies) => {
				replies.on('GET', '/restaurant/').reply(200, TWO_RESTAURANTS);
				replies.on('GET', TODAYS_RESERVATIONS).reply(200, [EVENING]);
			},
		});

		backend.on('GET', GDANSK_RESERVATIONS).reply(200, [LATE]);

		await chooseGdansk(user, backend);

		expect([backend.requests('GET', GDANSK_RESERVATIONS).length, shownIds()]).toEqual([1, ['9']]);
	});

	it('says there are no reservations on a day without any', async () => {
		await openReservationsPage([]);

		expect(screen.queryByText('Brak rezerwacji w tym dniu')).toBeInTheDocument();
	});

	it('does not call the day free when its reservations cannot be loaded', async () => {
		const user = userEvent.setup();
		const backend = await openReservationsPage([]);

		backend.on('GET', PICKED_DAYS_RESERVATIONS).reply(500, null);
		await pickDay(user, backend, '2026-12-20');

		expect(screen.queryByText('Brak rezerwacji w tym dniu')).not.toBeInTheDocument();
	});

	it('says when no reservation has the typed table, and clears the filter', async () => {
		const user = userEvent.setup();

		await openReservationsPage();
		await user.type(screen.getByPlaceholderText('Wpisz numer stolika'), '99');

		const message = screen.queryByText('Żadna rezerwacja nie pasuje do filtrów');

		await user.click(screen.getByRole('button', { name: 'Wyczyść filtry' }));

		expect(message).not.toBeNull();
		expect(screen.getByPlaceholderText('Wpisz numer stolika')).toHaveDisplayValue('');
		expect(shownIds()).toEqual(['7', '8', '9']);
	});
});
