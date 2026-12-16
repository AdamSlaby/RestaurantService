import {Location} from '@angular/common';
import {HttpBackend} from '@angular/common/http';
import {provideZoneChangeDetection} from '@angular/core';
import {SpyLocation} from '@angular/common/testing';
import {TestBed} from '@angular/core/testing';
import {Router} from '@angular/router';
import {NgbCalendar, NgbConfig, NgbDateStruct} from '@ng-bootstrap/ng-bootstrap';
import {waitFor} from '@testing-library/dom';
import {render} from '@testing-library/angular';

import {AppComponent} from '../app/app.component';
import {AppModule} from '../app/app.module';
import {PageNavigation} from '../app/service/page-navigation';
import {aRestaurantInfo} from './builders/restaurant-info';
import {StoredSession} from './builders/session';
import {FakeBackend} from './fake-backend';
import {FakePageNavigation} from './fake-page-navigation';
import {FixedCalendar} from './fixed-calendar';
import {setWindowWidth} from './window-width';

export interface RenderAppOptions {
  /** The restaurant the visitor picked on the start page; `null` when none was picked. */
  restaurantId?: number | null;
  /** A logged-in employee; by default nobody is logged in. */
  session?: StoredSession;
  /**
   * Declares the backend's replies for requests the page sends while it opens. Called
   * after the default footer reply is declared, so it can override it.
   */
  replies?: (backend: FakeBackend) => void;
  /**
   * The window width in pixels the page sees (`window.innerWidth`); by default the test
   * runner's real one, which is narrower than a desktop browser. Restored after each test.
   */
  windowWidth?: number;
  /** "Today" for ng-bootstrap's calendar (datepickers); by default the real date. */
  today?: NgbDateStruct;
}

export interface RenderedApp {
  backend: FakeBackend;
  navigation: FakePageNavigation;
}

/**
 * Where the router starts before the test opens its page. Testing Library runs the
 * router's initial navigation on render, and its default start is the restaurant
 * selection page, which loads data. This path matches no route, so the first
 * navigation shows the 404 page instead, which sends no requests and runs no guards.
 */
const START_PATH = '/test-start';

/**
 * Opens `url` in the whole app, as a user typing it into the address bar would:
 * real module, routes, guards, interceptor and services; only the backend and
 * full-page navigation are fakes. Starts from empty local and session storage.
 *
 * The public pages' footer loads the selected restaurant's details on every page;
 * the reply to that request is declared here, so tests only declare the replies of
 * their page; the `replies` option can override it.
 */
export async function renderApp(url: string, {restaurantId = 1, session, replies, windowWidth, today}: RenderAppOptions = {}): Promise<RenderedApp> {
  localStorage.clear();
  sessionStorage.clear();
  if (restaurantId !== null) {
    sessionStorage.setItem('restaurantId', String(restaurantId));
  }
  Object.entries(session ?? {}).forEach(([key, value]) => localStorage.setItem(key, value));
  if (windowWidth !== undefined) {
    setWindowWidth(windowWidth);
  }
  const backend = new FakeBackend();
  backend.on('GET', `/restaurant/info/${restaurantId}`).reply(200, aRestaurantInfo());
  replies?.(backend);
  const navigation = new FakePageNavigation();

  const {fixture, navigate} = await render(AppComponent, {
    imports: [AppModule],
    excludeComponentDeclaration: true,
    providers: [
      // The app bootstraps with zone.js (main.ts); TestBed defaults to zoneless since Angular 21.
      provideZoneChangeDetection(),
      {provide: HttpBackend, useValue: backend},
      {provide: PageNavigation, useValue: navigation},
      {provide: Location, useFactory: locationAt(START_PATH)},
      ...(today ? [{provide: NgbCalendar, useValue: new FixedCalendar(today)}] : []),
    ],
  });
  // Refresh the view whenever the Angular zone settles, as the running app does.
  // Testing Library 11 does not switch this on itself.
  fixture.autoDetectChanges();
  // Dialogs and other ng-bootstrap widgets open and close at once, not after an animation.
  TestBed.inject(NgbConfig).animation = false;
  await navigate(url);
  // A guard may start another navigation (a redirect) that the first one does not wait for.
  const router = TestBed.inject(Router);
  await waitFor(() => {
    if (router.currentNavigation()) {
      throw new Error('A navigation is still running');
    }
  });
  await backend.settled();

  return {backend, navigation};
}

/** Fails the test if the app sent a request for which the test declared no reply. Call it in `afterEach` of every flow spec. */
export function expectNoUnansweredRequests(): void {
  (TestBed.inject(HttpBackend) as FakeBackend).verify();
}

/** The address bar as Testing Library fakes it (`SpyLocation`), showing `path` before the first navigation. */
function locationAt(path: string): () => SpyLocation {
  return () => {
    const location = new SpyLocation();
    location.replaceState(path);
    return location;
  };
}
