import { screen, within } from '@testing-library/angular';

import { aDish } from '../../../../testing/builders/dish';
import { FakeBackend } from '../../../../testing/fake-backend';
import { expectNoUnansweredRequests, renderApp } from '../../../../testing/render-app';
import { Dish } from '../../../model/dish/dish';

const MENU = '/menu/dishes';
/** The menu shows its section navigation only in windows at least this wide. */
const NAVIGATION_FROM_WIDTH = 800;
const SECTIONS = ['Zupy', 'Dania główne', 'Ryby', 'Sałatki', 'Desery', 'Napoje'];

function menuWith(...dishes: Dish[]): (backend: FakeBackend) => void {
	return (backend) => backend.on('GET', MENU).reply(200, dishes);
}

/** The text of the section heading that comes last before `element` on the page. */
function headingAbove(element: HTMLElement): string | undefined {
	const above = screen
		.getAllByRole('heading', { level: 2 })
		.filter((heading) => heading.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);

	return above[above.length - 1]?.textContent?.trim();
}

/** The menu entry (list item) of the dish named `name`. */
function entryOf(name: string): HTMLElement {
	const entry = screen.getAllByRole('listitem').find((item) => within(item).queryByText(name) !== null);

	if (!entry) {
		throw new Error(`No menu entry for ${name}`);
	}

	return entry;
}

describe('Menu page', () => {
	afterEach(() => expectNoUnansweredRequests());

	it('has the menu as its only main heading', async () => {
		await renderApp('/menu', { replies: menuWith() });

		const mainHeadings = screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent?.trim());

		expect(mainHeadings).toEqual(['Menu']);
	});

	it('shows each dish under the heading of its type', async () => {
		await renderApp('/menu', {
			replies: menuWith(
				aDish({ id: 1, name: 'Żurek', type: 'Zupy' }),
				aDish({ id: 2, name: 'Schabowy', type: 'Dania główne' }),
				aDish({ id: 3, name: 'Dorsz', type: 'Ryby' }),
				aDish({ id: 4, name: 'Grecka', type: 'Sałatki' }),
				aDish({ id: 5, name: 'Sernik', type: 'Desery' }),
				aDish({ id: 6, name: 'Kompot', type: 'Napoje' }),
			),
		});

		const headings = ['Żurek', 'Schabowy', 'Dorsz', 'Grecka', 'Sernik', 'Kompot'].map((name) =>
			headingAbove(screen.getByText(name)),
		);

		expect(headings).toEqual(['Zupy', 'Dania główne', 'Ryby', 'Sałatki', 'Desery', 'Napoje']);
	});

	it('shows every dish of a type when the type has an odd number of dishes', async () => {
		await renderApp('/menu', {
			replies: menuWith(
				aDish({ id: 1, name: 'Żurek' }),
				aDish({ id: 2, name: 'Rosół' }),
				aDish({ id: 3, name: 'Pomidorowa' }),
			),
		});

		const headings = ['Żurek', 'Rosół', 'Pomidorowa'].map((name) => headingAbove(screen.getByText(name)));

		expect(headings).toEqual(['Zupy', 'Zupy', 'Zupy']);
	});

	it('shows a dish with its price in złoty and its ingredients', async () => {
		await renderApp('/menu', {
			replies: menuWith(aDish({ name: 'Żurek', price: 18.5, ingredients: 'żur, kiełbasa, jajko' })),
		});

		const entry = within(entryOf('Żurek'));

		expect(entry.queryByText('18,50 zł')).toBeInTheDocument();
		expect(entry.queryByText('żur, kiełbasa, jajko')).toBeInTheDocument();
	});

	it('marks a dish the restaurant recommends', async () => {
		await renderApp('/menu', { replies: menuWith(aDish({ name: 'Żurek', best: true })) });

		expect(within(entryOf('Żurek')).queryByText('polecane')).toBeInTheDocument();
	});

	it('does not mark a dish the restaurant does not recommend', async () => {
		await renderApp('/menu', {
			replies: menuWith(
				aDish({ id: 1, name: 'Żurek', best: true }),
				aDish({ id: 2, name: 'Rosół', best: false }),
			),
		});

		expect(within(entryOf('Rosół')).queryByText('polecane')).not.toBeInTheDocument();
	});

	it('offers a button for each menu section in the section navigation', async () => {
		await renderApp('/menu', { viewportWidth: NAVIGATION_FROM_WIDTH, replies: menuWith(aDish()) });

		const navigation = within(screen.getByRole('navigation', { name: 'Sekcje menu' }));
		const sectionsWithButton = SECTIONS.filter((name) => navigation.queryByRole('button', { name }) !== null);

		expect(sectionsWithButton).toEqual(SECTIONS);
	});

	it('leaves out the section navigation in a narrower window', async () => {
		await renderApp('/menu', { viewportWidth: NAVIGATION_FROM_WIDTH - 1, replies: menuWith(aDish()) });

		expect(screen.queryByRole('heading', { name: 'Zupy' })).toBeInTheDocument();
		expect(screen.queryByRole('navigation', { name: 'Sekcje menu' })).not.toBeInTheDocument();
	});
});
