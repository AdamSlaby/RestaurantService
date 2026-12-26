import { Location } from '@angular/common';
import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { SpyLocation } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { RouteConfigLoadStart, Router } from '@angular/router';

import { NgbCalendar, NgbConfig, NgbDateStruct } from '@ng-bootstrap/ng-bootstrap';
import { provideTranslateLoader, TranslateLoader } from '@ngx-translate/core';
import { render } from '@testing-library/angular';
import { filter, of } from 'rxjs';

import { AppComponent } from '../app/app.component';
import { appConfig, appInterceptors } from '../app/app.config';
import { isLanguage, Language } from '../app/i18n/languages';
import { PageNavigation } from '../app/service/page-navigation';
import { BACKEND_TEST_MESSAGES } from './backend-messages';
import { anOwnProfile } from './builders/own-profile';
import { aRestaurantInfo } from './builders/restaurant-info';
import { StoredSession } from './builders/session';
import { aType } from './builders/type';
import { FakeBackend } from './fake-backend';
import { FakePageNavigation } from './fake-page-navigation';
import { FixedCalendar } from './fixed-calendar';
import { LANGUAGE_TEXTS } from './language-texts';
import { keysOf } from './typed';
import { setViewportWidth } from './viewport';

export interface RenderAppOptions {
	/** The restaurant the visitor picked on the start page; `null` when none was picked. */
	restaurantId?: number | null;
	/** A logged-in employee, stored by an earlier page and known to the backend; by default nobody is logged in. */
	session?: StoredSession;
	/**
	 * Declares the backend's replies for requests the page sends while it opens. Called
	 * after the default header and footer replies are declared, so it can override them.
	 */
	replies?: (backend: FakeBackend) => void;
	/**
	 * The width in pixels of the test window itself, for parts the page shows or hides with CSS
	 * media queries; by default 785 (`browserViewport` in `angular.json`). Restored after each test.
	 */
	viewportWidth?: number;
	/** "Today" for ng-bootstrap's calendar (datepickers); by default the real date. */
	today?: NgbDateStruct;
	/** The instant the clock (`Date`, `Temporal.Now`) gives, for pages that read the clock themselves; by default the real one. */
	now?: Date;
	/** The language of the visitor's browser, which the app starts in; by default Polish, whatever the test browser's own. */
	browserLanguage?: Language;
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

/** Empty storage but the picked restaurant and the session, and a browser that asks for `browserLanguage`. */
function startVisit(restaurantId: number | null, session: StoredSession | undefined, browserLanguage: Language): void {
	localStorage.clear();
	sessionStorage.clear();
	vi.spyOn(navigator, 'languages', 'get').mockReturnValue([browserLanguage]);

	if (restaurantId !== null) {
		sessionStorage.setItem('restaurantId', String(restaurantId));
	}

	if (session) {
		keysOf(session).forEach((key) => localStorage.setItem(key, session[key]));
	}
}

/**
 * Opens `url` in the whole app, as a user typing it into the address bar would:
 * real configuration, routes, guards, interceptor and services; only the backend and
 * full-page navigation are fakes. Starts from empty local and session storage.
 *
 * The public pages' header loads the meal types and their footer the selected
 * restaurant's details on every page; the replies to those requests are declared here,
 * so tests only declare the replies of their page; the `replies` option can override them.
 */
export async function renderApp(
	url: string,
	{ restaurantId = 1, session, replies, viewportWidth, today, now, browserLanguage = 'pl' }: RenderAppOptions = {},
): Promise<RenderedApp> {
	startVisit(restaurantId, session, browserLanguage);

	vi.useFakeTimers({
		toFake: [
			'setTimeout',
			'clearTimeout',
			'setInterval',
			'clearInterval',
			...(now ? (['Date', 'Temporal'] as const) : []),
		],
	});

	if (now) {
		vi.setSystemTime(now);
	}

	if (viewportWidth !== undefined) {
		await setViewportWidth(viewportWidth);
	}

	const backend = await FakeBackend.start();

	backend.on('GET', `/restaurant/info/${restaurantId}`).reply(200, aRestaurantInfo());
	backend.on('GET', '/menu/type/').reply(200, [aType()]);
	answerWhoIsLoggedIn(backend, session);
	replies?.(backend);

	const navigation = new FakePageNavigation();

	const { fixture, navigate } = await render(AppComponent, {
		providers: [
			...appConfig.providers,
			provideTranslateLoader((): TranslateLoader => ({
				getTranslation: (lang) =>
					of({ ...(isLanguage(lang) ? LANGUAGE_TEXTS[lang] : {}), test: BACKEND_TEST_MESSAGES }),
			})),
			provideHttpClient(withXhr(), withInterceptors([...appInterceptors, backend.interceptor])),
			{ provide: PageNavigation, useValue: navigation },
			{ provide: Location, useFactory: locationAt(START_PATH) },
			...(today ? [{ provide: NgbCalendar, useValue: new FixedCalendar(today) }] : []),
		],
	});

	// Refresh the view whenever change detection is scheduled, as the running app does.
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

function answerWhoIsLoggedIn(backend: FakeBackend, session: StoredSession | undefined): void {
	if (session) {
		const { fullName, role, employeeId } = session;

		backend
			.on('GET', '/employee/own/profile')
			.reply(200, anOwnProfile({ fullName, role, employeeId: Number(employeeId) }));
	} else {
		backend.on('GET', '/employee/own/profile').reply(401, null);
	}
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
