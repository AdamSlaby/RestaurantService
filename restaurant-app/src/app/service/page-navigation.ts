import {Injectable} from '@angular/core';

/**
 * Full-page navigation (the browser loads a new document).
 *
 * Wraps `window.location` so that tests can substitute it: a real full-page
 * navigation inside a test would unload the test runner's page.
 */
@Injectable({
  providedIn: 'root'
})
export class PageNavigation {

  /** Loads `url` in place of the current page; the current page leaves the history. */
  replace(url: string): void {
    window.location.replace(url);
  }

  /** Loads `url` as a new history entry, like following a link. */
  assign(url: string): void {
    window.location.assign(url);
  }
}
