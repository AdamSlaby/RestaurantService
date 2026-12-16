import { screen, within } from '@testing-library/angular';

/** The list's pagination: the navigation landmark with ng-bootstrap's "Previous" control. */
export function pagination(): HTMLElement {
	const found = screen.getAllByRole('navigation').find((nav) => within(nav).queryByLabelText('Previous'));

	if (!found) {
		throw new Error('No pagination on the screen');
	}

	return found;
}

/**
 * A page's entry in the pagination, found by its number. ng-bootstrap renders the entries as
 * `<a href="">`, which browsers treat as links but Testing Library 10 does not (it wants a non-empty href).
 */
export function pageEntry(page: string): HTMLElement {
	return within(pagination()).getByText(page);
}

/** The number of the page the pagination marks as current (`aria-current="page"`). */
export function currentPage(): string | undefined {
	const current = within(pagination())
		.getAllByText(/^\s*\d+\s*$/)
		.find((entry) => entry.getAttribute('aria-current') === 'page');

	return current?.textContent?.trim();
}
