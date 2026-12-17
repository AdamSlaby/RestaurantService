import { Injectable } from '@angular/core';

/**
 * Full-page navigation (the browser loads a new document), for addresses outside the app.
 *
 * Wraps `window.location` so that tests can substitute it: a real full-page
 * navigation inside a test would unload the test runner's page.
 */
@Injectable({
	providedIn: 'root',
})
export class PageNavigation {
	/** Loads `url` as a new history entry, like following a link. */
	assign(url: string): void {
		window.location.assign(url);
	}
}
