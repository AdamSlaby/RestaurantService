import { screen } from '@testing-library/angular';

import { expectNoUnansweredRequests, renderApp } from '../../testing/render-app';

describe('Style guide', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('lists every colour token', async () => {
		await renderApp('/styleguide', { restaurantId: null });

		const listed = ['--color-black', '--color-grey-800', '--color-active'].filter(
			(token) => screen.queryByText(token) !== null,
		);

		expect(listed).toEqual(['--color-black', '--color-grey-800', '--color-active']);
	});

	it("shows the sample field's message", async () => {
		await renderApp('/styleguide', { restaurantId: null });

		expect(screen.queryByText('Imię jest wymagane')).toBeInTheDocument();
	});
});
