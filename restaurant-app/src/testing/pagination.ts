import {screen, within} from '@testing-library/angular';

/** The list's pagination: the navigation landmark whose list marks the current page. */
export function pagination(): HTMLElement {
  const found = screen.getAllByRole('navigation').find(nav => within(nav).queryByRole('listitem', {current: 'page'}));
  if (!found) {
    throw new Error('No pagination with a current page on the screen');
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
