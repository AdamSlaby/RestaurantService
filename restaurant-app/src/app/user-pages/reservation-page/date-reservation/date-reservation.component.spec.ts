import {screen} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {expectNoUnansweredRequests, renderApp} from '../../../../testing/render-app';

const TODAY = {year: 2026, month: 12, day: 10};

// The page sends the picked day as 14:00 local time.
const HOURS_FOR_15_DECEMBER = `/restaurant/reservation/hours?date=${new Date(2026, 11, 15, 14, 0).toISOString()}&people=2&restaurant=1`;

describe('Reservation date step', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('shows each available hour as the restaurant\'s time the backend sends', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/reservation', {today: TODAY});
    backend.on('GET', HOURS_FOR_15_DECEMBER).reply(200, [{hour: '2026-12-15T17:00:00', tables: [3]}]);

    await user.click(screen.getByRole('button', {name: '2'}));
    await user.click(screen.getByRole('gridcell', {name: 'wtorek, 15 grudnia 2026'}));
    await backend.settled();

    expect(screen.queryByRole('button', {name: '17:00'})).not.toBeNull();
  });

  it('names the group-size list after its label', async () => {
    await renderApp('/reservation', {today: TODAY});

    expect(screen.queryByRole('combobox', {name: 'Grupa osób'})).not.toBeNull();
  });
});
