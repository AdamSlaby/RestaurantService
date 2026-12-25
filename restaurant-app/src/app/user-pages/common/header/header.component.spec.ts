import { screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';

type User = ReturnType<typeof userEvent.setup>;

const CATEGORIES = ['zupy', 'dania główne', 'ryby', 'sałatki', 'desery', 'napoje'];

/** Any public page has the header; the menu page needs only its dish list. */
async function openAPublicPage(): Promise<void> {
	await renderApp('/menu', {
		replies: (backend) => {
			backend.on('GET', '/menu/dishes').reply(200, []);
			backend.on('GET', '/menu/type/').reply(200, []);
		},
	});
}

/** The test runner's window is narrower than Bootstrap's large breakpoint, so the navigation starts collapsed. */
async function expandTheNavigation(user: User): Promise<void> {
	await user.click(screen.getByRole('button', { name: 'Nawigacja' }));
}

function visibleCategories(): string[] {
	return CATEGORIES.filter((name) => screen.queryByRole('link', { name }) !== null);
}

describe('Public page header', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('keeps the menu categories hidden until the menu button is used', async () => {
		const user = userEvent.setup();

		await openAPublicPage();

		await expandTheNavigation(user);

		expect(screen.queryByRole('button', { name: 'menu' })).toBeInTheDocument();
		expect(visibleCategories()).toEqual([]);
	});

	it('shows the menu categories when the menu button is clicked', async () => {
		const user = userEvent.setup();

		await openAPublicPage();

		await expandTheNavigation(user);
		await user.click(screen.getByRole('button', { name: 'menu' }));

		expect(visibleCategories()).toEqual(CATEGORIES);
	});

	// focus() rather than user.tab(): in Karma, Tab starts in the test reporter's links.
	it('lets a keyboard user open the menu categories with Enter', async () => {
		const user = userEvent.setup();

		await openAPublicPage();

		await expandTheNavigation(user);
		screen.getByRole('button', { name: 'menu' }).focus();
		await user.keyboard('{Enter}');

		expect(visibleCategories()).toEqual(CATEGORIES);
	});
});
