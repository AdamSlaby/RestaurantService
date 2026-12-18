import { Location } from '@angular/common';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { SpyLocation } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { RouteConfigLoadStart, Router } from '@angular/router';

import { NgbCalendar, NgbConfig, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { render } from '@testing-library/angular';
import { filter } from 'rxjs';

import { AppComponent } from '../app/app.component';
import { appConfig, appInterceptors } from '../app/app.config';
import { PageNavigation } from '../app/service/page-navigation';
import { aRestaurantInfo } from './builders/restaurant-info';
import { StoredSession } from './builders/session';
import { FakeBackend } from './fake-backend';
import { FakePageNavigation } from './fake-page-navigation';
import { FixedCalendar } from './fixed-calendar';
import { setViewportWidth } from './viewport';
import { setWindowWidth } from './window-width';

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
	/**
	 * The width in pixels of the test window itself, for parts the page shows or hides with CSS
	 * media queries; by default 785 (`browserViewport` in `angular.json`). Restored after each test.
	 */
	viewportWidth?: number;
	/** "Today" for ng-bootstrap's calendar (datepickers); by default the real date. */
	today?: NgbDateStruct;
}

export interface RenderedApp {
	backend: FakeBackend;
	navigation: FakePageNavigation;
	/** The address the app shows now, as the router has it (`/login`). */
	url: () => string;
	/** Paths of the lazy routes whose code the router started to load since the page was opened (`admin`). */
	lazyRoutesLoaded: string[];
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
 * real configuration, routes, guards, interceptor and services; only the backend and
 * full-page navigation are fakes. Starts from empty local and session storage.
 *
 * The public pages' footer loads the selected restaurant's details on every page;
 * the reply to that request is declared here, so tests only declare the replies of
 * their page; the `replies` option can override it.
 */
export async function renderApp(
	url: string,
	{ restaurantId = 1, session, replies, windowWidth, viewportWidth, today }: RenderAppOptions = {},
): Promise<RenderedApp> {
	localStorage.clear();
	sessionStorage.clear();

	vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });

	if (restaurantId !== null) {
		sessionStorage.setItem('restaurantId', String(restaurantId));
	}

	Object.entries(session ?? {}).forEach(([key, value]) => localStorage.setItem(key, value));

	if (windowWidth !== undefined) {
		setWindowWidth(windowWidth);
	}

	if (viewportWidth !== undefined) {
		await setViewportWidth(viewportWidth);
	}

	const backend = await FakeBackend.start();

	backend.on('GET', `/restaurant/info/${restaurantId}`).reply(200, aRestaurantInfo());
	replies?.(backend);

	const navigation = new FakePageNavigation();

	const { fixture, navigate } = await render(AppComponent, {
		providers: [
			...appConfig.providers,
			provideHttpClient(withXhr(), withInterceptors([...appInterceptors, backend.interceptor])),
			{ provide: PageNavigation, useValue: navigation },
			{ provide: Location, useFactory: locationAt(START_PATH) },
			...(today ? [{ provide: NgbCalendar, useValue: new FixedCalendar(today) }] : []),
		],
	});

	// Refresh the view whenever the Angular zone settles, as the running app does.
	// Testing Library 11 does not switch this on itself.
	fixture.autoDetectChanges();
	// Dialogs and other ng-bootstrap widgets open and close at once, not after an animation.
	TestBed.inject(NgbConfig).animation = false;

	const router = TestBed.inject(Router);
	const lazyRoutesLoaded: string[] = [];

	router.events
		.pipe(filter((event) => event instanceof RouteConfigLoadStart))
		.subscribe((event) => lazyRoutesLoaded.push(event.route.path ?? ''));
	await navigate(url);

	// A guard may start another navigation (a redirect) that the first one does not wait for; settled() waits for it.
	await backend.settled();

	return { backend, navigation, url: () => router.url, lazyRoutesLoaded };
}

/** Fails the test if the app sent a request for which the test declared no reply. Call it in `afterEach` of every flow spec. */
export function expectNoUnansweredRequests(): void {
	FakeBackend.current().verify();
}

/** The address bar as Testing Library fakes it (`SpyLocation`), showing `path` before the first navigation. */
function locationAt(path: string): () => SpyLocation {
	return () => {
		const location = new SpyLocation();

		location.replaceState(path);

		return location;
	};
}
