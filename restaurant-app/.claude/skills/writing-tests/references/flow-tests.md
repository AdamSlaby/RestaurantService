# Flow tests

Flow tests drive a page the way a user does: open a URL, type, click, read the screen.
The backend is faked at the HTTP layer, so the real services, guards and interceptors
run, and the flow tests cover the services that only forward calls to the backend.

The examples below are the approved shape (plan step 0.5, the login page). They are
written out here on purpose instead of pointing at spec files, which move and change
during the migration. When a real spec and this file disagree, this file wins; fix the
spec or raise it with the owner.

## What each flow test must be

- About one behaviour a user can observe: what the page shows, what request was sent,
  what was stored, where the app went.
- Driven only through the screen and the fake backend. Never call component methods,
  read component fields, inject services, or query by CSS class or element id.
- Written so that it survives the component being rewritten (standalone, signals,
  signal forms, split into child components) without edits.

Every form gets at least: one test per validation rule that blocks submit, one
successful submit asserting the full request body, and one backend-error case.

## File and structure

- The spec sits next to the page's component: `login-page.component.ts` →
  `login-page.component.spec.ts`. A spec for something that spans pages (the 401
  interceptor) sits next to that code.
- One `describe` named after the page in English (`'Login page'`), or after the
  behaviour for cross-cutting specs (`'Expired session'`), then flat `it`s.
- Every flow spec has `afterEach(() => expectNoUnansweredRequests());`: a request for
  which the test declared no reply fails the test.

## Names

English sentences stating the behaviour. Polish UI text belongs in the assertions,
not in the name:

- `shows the required-username message and sends nothing when the username is empty`
- not `shows "Nazwa użytkownika jest wymagana" …`

## Opening a page: `renderApp`

```ts
const {backend, navigation} = await renderApp('/login');
const {navigation} = await renderApp('/admin/restaurant', {session: ADMIN, replies: rejectingTheToken});
```

`renderApp(url, options)` (in `src/testing/render-app.ts`) opens `url` in the whole app
as if typed into the address bar: real configuration, routes, guards, interceptors and
services. It starts from empty local and session storage and returns:

- `backend`: the fake backend (below).
- `url()`: the address the app shows now, as the router has it (`'/login'`). Navigation
  inside the app (guards, login, logout, the 401 path) is router navigation since E4;
  assert where it ended with `url()`. A redirect chain ends in one navigation, so `url()`
  is where the user lands (a manager on an admin-only page: `/admin`, the dashboard).
- `lazyRoutesLoaded`: paths of the lazy routes whose code the router started to load
  (`['admin']`), from the router's `RouteConfigLoadStart`; works whatever other specs
  already loaded, unlike watching script requests.
- `navigation`: records full-page loads to addresses outside the app (only the PayPal
  and PayU redirects) instead of performing them; `navigation.pageLoads` is a list of
  `{method: 'assign', url}`.

Options:

| Option | Default | Use |
|---|---|---|
| `restaurantId` | `1` | The restaurant picked on the start page (session storage, needed by `RestaurantGuard`). `null` for none |
| `session` | nobody logged in | A logged-in employee, as the login page stores it: `aSession({role: 'admin'})` |
| `today` | the real date | "Today" for ng-bootstrap's calendar (`NgbCalendar.getToday`, via `src/testing/fixed-calendar.ts`), for pages with a datepicker: `{year: 2026, month: 12, day: 10}` |
| `replies` | none | `backend => { backend.on(...)... }` for requests the page sends **while it opens**; declared before navigation |
| `viewportWidth` | 785 px | Resizes the test window itself (Vitest's `page.viewport`, height 600), for parts a page shows or hides with CSS media queries (the worker shell's menu labels from 1200 px, the order page's basket panel from 1200 px, the menu's section dots from 800 px); a hidden part stays in the page, so assert with role queries (they skip `display: none`) or `toBeVisible()`, not with `toBeInTheDocument()` on a text query. Waits for the window's `resize` event before the app starts, and the setup file restores the size after the test, also waiting, so a late `resize` cannot reach the next test (the worker shell collapses its menu on every resize) |
| `browserLanguage` | `'pl'` | The language the visitor's browser asks for, which the app starts in when nothing is stored; the test browser's own (en-US) would start it in English. Tests assert the Polish texts, so leave it out unless the test is about another language |

The footer of public pages loads the restaurant's details on every page; `renderApp`
declares that reply, and `replies` can override it.

All app setup lives in `render-app.ts`, so the standalone migration (D1), Testing
Library bumps and the session service (E2) change one file, not every spec. Do not
put `TestBed` calls in specs.

## The fake backend

MSW style: declare how the backend answers **before** acting, read what it received
**after**. Paths are without the base URL.

```ts
backend.on('POST', '/employee/login').reply(200, aLoginResponse());   // arrange

await submitLoginForm(user, 'jkowalski', 'tajne-haslo');              // act
await backend.settled();

const bodies = backend.requests('POST', '/employee/login').map(request => request.body);
expect(bodies).toEqual([{username: 'jkowalski', password: 'tajne-haslo'}]);
```

- `on(method, path).reply(status, body)`: every matching request gets this reply,
  until another `on` for the same method and path replaces it. Use real status codes
  and the body shape the backend really returns (check `../restaurantservice`).
- `on(method, path).replyLater(status, body)`: only the next matching request gets this
  reply, and only after the test calls `release()` on the handle it returns; later requests
  get the `reply` again. Requests are matched in the order the app sent them. `settled()` does
  not wait for a held reply, as a slow network does not stop the user: settle, act again, then
  `release()` and `settled()` to let the late answer arrive (used for "an earlier page's answer
  arrives after the search").
- `requests(method, path)`: what arrived, oldest first, each `{body, headers}`.
  "Sends nothing" is `expect(backend.requests('POST', LOGIN)).toEqual([])`.
- Replies arrive asynchronously, like real responses. **An act that sends requests
  ends with `await backend.settled()`**, which waits until every reply has arrived and
  the page has processed it. After that, assertions are synchronous, and an
  "is absent" assertion cannot pass just because the reply had not arrived yet.
- It runs on msw (from C1b): the app's requests go through its real HTTP stack and
  `XMLHttpRequest`, and msw answers them in the page with interceptors, not a service
  worker (the spec files run in parallel frames, which would race to register one).
  Bodies arrive as the server would read them: JSON parsed, multipart as `FormData`, other
  text as a string; a `Date` in a builder arrives as a string. A string reply goes out as
  `text/plain` (the payment links), anything else as JSON. Header names are given in
  their usual capitalisation (`Authorization`), as the browser reports them in lower case.
- A request without a declared reply gets a network error at once (status 0), and
  `expectNoUnansweredRequests()` fails the test after it. It fails softly (`expect.soft`), without
  throwing: a throwing `afterEach` skips the hooks after it (TestBed's reset, the window's size),
  and then every later test of the file failed or timed out too.
- `settled()` counts the requests in flight through the fake's own HTTP interceptor,
  which `renderApp` adds after the app's (`appInterceptors` from `app.config.ts`), until
  each answer has reached the page's code, and also waits
  for a running navigation (a click that opens another page, a guard's redirect).
  (`ApplicationRef.isStable` was tried and never turned stable on the employee details
  page.) Never use `HttpTestingController` or `TestRequest` in a spec.

## Fake timers (from C1c)

Flow tests run on a fake clock: `renderApp` calls `vi.useFakeTimers()` for `setTimeout`
and `setInterval`, and the setup file switches real timers back on after every test.
`Date` is faked only when the test passes `now`: a page that reads `new Date()` itself
(today's list, a "now" line) is opened with `now` at a fixed instant, never on the real
clock. Pick an instant that is the same local day in Warsaw, New York and Auckland
(05:00 to 11:00 UTC), so one expected request or heading holds in every zone, and make
any day the test picks a different one. `today` only fixes ng-bootstrap's calendar. The app's own timers (scroll
and focus timers, the 500 ms menu measurement) cost no wall time.

- `settled()` moves the clock in 10 ms steps until no request or navigation is
  running, then three times runs change detection, lets one real animation frame pass and
  moves the clock one step, and runs change detection once more. The app runs without
  zone.js and the faked timers do not schedule change detection, so it is triggered by hand; the real frames give
  browser work the fake clock does not drive (reading response bodies, for one) its turn.
  Without them the pagination tests failed at random when all spec files ran in parallel
  (two of 782 per run, a different two each time). After the frames it checks again and
  repeats the whole wait while a request or navigation is running: on a busy machine the
  browser may handle the last click only during those frames, and that click can send a
  request (found with the "goes back to the first page … after a search/Reset" tests,
  which failed in about every second full run under CPU load).
- Every `userEvent.setup()` gets `delay: null` and `advanceTimers` from the setup file,
  so the specs call it as before. `delay: null` skips user-event's pause after every
  keystroke and click, which made typing-heavy specs slower on a fake clock than on a
  real one (invoice form: 58 s real, 99 s fake with pauses, 16 s fake without). An
  option a test passes itself wins.
- `waitFor` and `findBy…` work on the fake clock through a `jest` shim in the setup file
  (Testing Library advances only Jest's fake timers).
- A click that starts a navigation needs `await backend.settled()` before the next query,
  also when no request is sent (the reservation steps helper ends with one).
- A test that cannot run on the fake clock calls `vi.useRealTimers()` right after
  `renderApp` and says why in one line. None needs it so far.

## Finding elements

A test should find elements the way users do, sighted or using assistive technology.
Take the first query in this order that works, as Testing Library recommends:

| # | Query | Use for |
|---|---|---|
| 1 | `getByRole` with `name` | Almost everything: buttons, links, headings, checkboxes, selects, tables, dialogs. `screen.getByRole('button', {name: 'Zaloguj się'})`. If something cannot be found by role, the page may be inaccessible there; say so in the report |
| 2 | `getByLabelText` | Form fields that have a label: this is how users find fields in a form |
| 3 | `getByPlaceholderText` | Fields with only a placeholder. A placeholder is not a substitute for a label, but better than anything below |
| 4 | `getByText` | Non-interactive text: messages, paragraphs, values in tables |
| 5 | `getByDisplayValue` | A field identified by the value it already holds (an edit form filled from the backend) |
| 6 | `getByAltText` | Images, by their `alt` |
| 7 | `getByTitle` | Last resort: screen readers do not read `title` reliably and sighted users do not see it |
| 8 | `getByTestId` | Not used without the owner's approval (see below). Users cannot see or hear a test id, so a test that finds an element by one still passes when its visible text or role is wrong, and it adds markup to production templates only for tests |

In this app:

- The login form has no labels, and the owner keeps it that way, so its fields are
  found with `getByPlaceholderText`. `getByRole('textbox', {name})` does not work
  there: Testing Library does not derive a name from a placeholder, and a password
  field has no role at all.
- Pass names and texts as exact strings, not regular expressions: the test then also
  checks the exact wording the user sees.
- Never CSS classes, element ids or `querySelector`. Test ids only with the owner's
  approval: the plan prefers adding the missing label or `aria-label` (a `fix(a11y):`
  commit). If an element cannot be found by any query in rows 1–7, report it with the
  options (a role and accessible name, or a test id) instead of working around it.
  Likely cases: chart containers (ngx-charts) and the schedule calendar (FullCalendar).

Use `getBy…` when the element must be there (it throws with a DOM dump), `queryBy…`
only to assert absence.

## Interacting

- `const user = userEvent.setup();` at the start of each test; `await` every action.
- Repeated steps that are not what the test is about go into a small function at the
  top of the spec, named as the user step:

  ```ts
  type User = ReturnType<typeof userEvent.setup>;

  async function submitLoginForm(user: User, username: string, password: string): Promise<void> {
    await user.type(screen.getByPlaceholderText('Nazwa użytkownika'), username);
    await user.type(screen.getByPlaceholderText('Hasło'), password);
    await user.click(screen.getByRole('button', {name: 'Zaloguj się'}));
  }
  ```

  A test about one field spells its steps out instead (see the required-field tests).

## Arrange, act, assert

As in unit tests: three blocks separated by one blank line, no `// given` comments, no
`if`, loops or `try/catch` in a test body.

- Arrange: `userEvent.setup()`, `renderApp(...)`, `backend.on(...)`.
- Act: user steps, then `await backend.settled()` if requests were sent or a navigation started.
- Assert: the screen, `backend.requests(...)`, storage, `url()`, and `navigation.pageLoads` for the payment redirects.

## Assertions

Compare whole values, so that extra or missing fields fail the test:

| Outcome | Assertion |
|---|---|
| A message is shown | `expect(screen.queryByText('Hasło jest wymagane')).toBeInTheDocument();` |
| A message is not shown (after `settled()`) | `expect(screen.queryByText('…')).not.toBeInTheDocument();` |
| A button is disabled | `expect(screen.getByRole('button', {name: 'Zapisz'})).toBeDisabled();` |
| A field's value | `expect(screen.getByLabelText('Tytuł')).toHaveValue('');` (an empty number field: `.not.toHaveValue()`) |
| Request body | `expect(backend.requests(...).map(request => request.body)).toEqual([{…}]);` |
| Nothing sent | `expect(backend.requests('POST', LOGIN)).toEqual([]);` |
| What was stored | `expect(contentsOf(localStorage)).toEqual({…});` (`src/testing/storage.ts`) |
| Where the app navigated | `expect(url()).toBe('/admin');` |
| Stayed on the page | `expect(url()).toBe('/login');` |
| Left the app (payment) | `expect(navigation.pageLoads).toEqual([{method: 'assign', url: 'https://…'}]);` |
| No lazy code loaded | `expect(lazyRoutesLoaded).toEqual([]);` |

The DOM matchers (`toBeInTheDocument`, `toBeDisabled`, `toHaveValue`, `toBeVisible`, …)
are Vitest browser mode's own, compatible with jest-dom and registered on `expect`
without a setup import; `tsconfig.spec.json` lists `vitest/browser` for their types
(plan step C3; the `@testing-library/jest-dom` package does not load in the browser, it
needs Node's `process`). Prefer them to reading DOM properties (`(… as HTMLInputElement).value`),
which also saves the type assertion. When a test has to read a value itself, the typed helpers in
`src/testing/typed.ts` do it without a type assertion or `!`, and fail the test, naming what they found,
when the page holds something else: `shownValue(element)` for a form field's value (an input, a text area
or a list), `asInstance(value, Kind)` for an element of one kind (a row from `closest('tr')`, a select's
options) or a `FormData` body, `fieldOf(body, 'openingHours', 0, 'fromHour')` for a value in a request body,
`itemsOf(value)` to map over a list in one, `keysOf(values)` for a test value object's typed keys. A helper
that scopes queries to a part of the page returns `Queries` (`src/testing/queries.ts`), the type of
`within(element)`. A test asserting text the test itself put into a reply proves
only that the page copies it; when the page must show its own text, reply with a
different text, as in the invalid-credentials test below.

## Test data

Builders in `src/testing/builders`, as in unit tests: `aLoginResponse`, `aSession`,
`aRestaurantInfo`, each with realistic Polish defaults and `Partial` overrides. A test
spells out only the values its assertion depends on.

## Current behaviour and `// BUG?`

Same as in unit tests: write the test for what the app does today, put the reason
above it, list it in the report. The fix is its own `fix:` commit, which rewrites the
test to the corrected behaviour. Example from step 0.5, before its fix:

```ts
// BUG? The backend answers rejected credentials with 401, and the 401 interceptor
// takes that for an expired session: it clears the storage and reloads /login, so the
// message from the previous test is replaced by an empty form almost at once.
it('reloads the login page when the backend rejects the credentials', async () => { … });
```

After the fix it became `stays on the login page when the backend rejects the credentials`.

## Mutation check

Required for flow tests too ([mutation-check.md](mutation-check.md)). Typical
mutations:

| Test says | Mutation |
|---|---|
| shows a required message and sends nothing | drop the validator; drop `!form.invalid &&` from `(ngSubmit)` |
| sends the entered values | send one field's value under another key |
| stores the session | drop one `localStorage.setItem` |
| navigates | drop the navigation call |
| shows the backend error | ignore the error body |
| interceptor reacts to 401 | drop its condition, its storage clear or its redirect |

## Example: a page with a form (login)

```ts
import {screen} from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import {aLoginResponse} from '../../../testing/builders/login-response';
import {expectNoUnansweredRequests, renderApp} from '../../../testing/render-app';
import {contentsOf} from '../../../testing/storage';

type User = ReturnType<typeof userEvent.setup>;

const LOGIN = '/employee/login';

async function submitLoginForm(user: User, username: string, password: string): Promise<void> {
  await user.type(screen.getByPlaceholderText('Nazwa użytkownika'), username);
  await user.type(screen.getByPlaceholderText('Hasło'), password);
  await user.click(screen.getByRole('button', {name: 'Zaloguj się'}));
}

describe('Login page', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('shows the required-username message and sends nothing when the username is empty', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');

    await user.type(screen.getByPlaceholderText('Hasło'), 'tajne-haslo');
    await user.click(screen.getByRole('button', {name: 'Zaloguj się'}));

    expect(screen.queryByText('Nazwa użytkownika jest wymagana')).toBeInTheDocument();
    expect(backend.requests('POST', LOGIN)).toEqual([]);
  });

  it('sends the entered username and password to the backend', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(200, aLoginResponse());

    await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
    await backend.settled();

    const bodies = backend.requests('POST', LOGIN).map(request => request.body);
    expect(bodies).toEqual([{username: 'jkowalski', password: 'tajne-haslo'}]);
  });

  it('stores the session the backend returns after a successful login', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(200, aLoginResponse({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      fullName: 'Jan Kowalski',
      role: 'manager',
      restaurantId: 3,
      employeeId: 12,
    }));

    await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
    await backend.settled();

    expect(contentsOf(localStorage)).toEqual({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      fullName: 'Jan Kowalski',
      role: 'manager',
      restaurantId: '3',
      employeeId: '12',
    });
  });

  it('opens the dashboard after a successful login', async () => {
    const user = userEvent.setup();
    const {backend, url} = await renderApp('/login');
    acceptingTheLogin(backend);   // replies to the login and to the dashboard it opens

    await submitLoginForm(user, 'jkowalski', 'tajne-haslo');
    await backend.settled();

    expect(url()).toBe('/admin');
  });

  it('shows its own invalid-credentials message when the backend rejects the credentials, whatever the backend says', async () => {
    const user = userEvent.setup();
    const {backend} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(401, {password: 'Invalid user credentials'});

    await submitLoginForm(user, 'jkowalski', 'zle-haslo');
    await backend.settled();

    expect(screen.queryByText('Hasło lub nazwa użytkownika są nieprawidłowe')).toBeInTheDocument();
  });

  it('stays on the login page when the backend rejects the credentials', async () => {
    const user = userEvent.setup();
    const {backend, url} = await renderApp('/login');
    backend.on('POST', LOGIN).reply(401, {password: 'Hasło lub nazwa użytkownika są nieprawidłowe'});

    await submitLoginForm(user, 'jkowalski', 'zle-haslo');
    await backend.settled();

    expect(url()).toBe('/login');
  });
});
```

The approved spec also has the required-password case and the username-of-spaces
case, shaped like the first test.

## Example: a page that loads data when it opens (401 interceptor)

```ts
import {aSession} from '../../testing/builders/session';
import {FakeBackend} from '../../testing/fake-backend';
import {expectNoUnansweredRequests, renderApp} from '../../testing/render-app';
import {contentsOf} from '../../testing/storage';

// Any worker page will do. An admin's restaurant page loads the restaurant list
// without a token (navigation) and the restaurant's details with one.
const PAGE = '/admin/restaurant';
const ADMIN = aSession({role: 'admin', restaurantId: '1'});

function rejectingTheToken(backend: FakeBackend): void {
  backend.on('GET', '/restaurant/').reply(200, []);
  backend.on('GET', '/restaurant/details/1').reply(401, null);
}

describe('Expired session', () => {
  afterEach(() => expectNoUnansweredRequests());

  it('clears the stored session when a request sent with a token is rejected with 401', async () => {
    await renderApp(PAGE, {session: ADMIN, replies: rejectingTheToken});

    expect(contentsOf(localStorage)).toEqual({});
  });

  it('opens the login page when a request sent with a token is rejected with 401', async () => {
    const {url} = await renderApp(PAGE, {session: ADMIN, replies: rejectingTheToken});

    expect(url()).toBe('/login');
  });
});
```

Here opening the page is the act: `renderApp` waits for the replies itself, so there is
no separate `settled()`. The replies are declared through the `replies` option because
the page sends its requests while it opens.

## Inside `render-app.ts` (do not "fix" these)

Facts about Angular Testing Library 11 that the helper works around; check them again
when Testing Library is bumped:

- It does not call `autoDetectChanges()`; the helper does, so the view refreshes whenever
  change detection is scheduled (a signal, an event, `markForCheck`), as in the running app.
  That happens a moment after the action, not within it: a test that reads the page right after
  a click whose effect a widget writes later (`ngModel` writes its value in a microtask) waits
  with `settled()` first.
- ng-bootstrap animates dialogs and other widgets; a closing dialog stays in the page
  until its animation ends, so a test could see a dialog the app has already closed. The
  helper sets `NgbConfig.animation = false`.
- It always imports `RouterTestingModule.withRoutes([])` and runs the router's initial
  navigation, which would open the restaurant selection page and load data. The helper
  starts `SpyLocation` on an unmatched path (`/test-start`, the 404 page) instead.
- Its `navigate(url)` calls `router.navigate([url])`, so a `#fragment` ends up inside the
  path (`/menu#fish` opens the 404 page) and query strings are rebuilt by hand. No test
  needs a fragment yet. When one does, have `renderApp` call `router.navigateByUrl(url)`
  instead.

Global state outside the app is reset after every test by `afterEach` in `src/test-setup.ts`:
the test window's size (`viewportWidth` option) and `<body>`'s classes and inline style, which
ng-bootstrap dialogs (`NgbModal`, for example the order page's basket) change and leave
behind when a test ends with a dialog open. Something new of this kind belongs there too.

An unhandled promise rejection is reported late, after the test that caused it has ended. Under Karma and Jasmine (until C1) it failed the
`afterAll` of whatever spec ran next, in random order, so it showed in some runs only
("An error was thrown in afterAll … Uncaught (in promise)"). How Vitest shows it is not
yet observed; note it here the first time it happens. After a change that opens or
closes dialogs or chains promises, run the suite at least three times.

Things a flow test cannot observe in the test browser, so they stay untested (say so in the report):
scrolling (`scrollIntoView`, scroll position) and anything the page computes from element
positions while scrolling (`getBoundingClientRect`). Bootstrap scrolls smoothly, so the
result depends on timing and on the runner's small window.

## Runner specifics and what changes later

Vitest from C1, in browser mode: the specs run in headless Chromium (Playwright, the
executable from `CHROME_BIN`), with the app's CSS, real layout and media queries, as under
Karma before. jsdom was tried first and rejected (owner, C1): no layout and no global CSS,
so FullCalendar kept its events hidden and tests that expect something to appear after a
click passed even when nothing happened. Use the Vitest globals (`describe`, `it`,
`afterEach`, `expect`, `vi`) and standard matchers. Planned changes that touch these tests:

| Step | Change |
|---|---|
| C1 | Done: Vitest in browser mode; the global `afterEach` moved to `src/test-setup.ts`. C1b done: fake backend on msw 3 (in-page interceptors), specs unchanged |
| C3 | Done: `not.toBeNull()` / `toBeNull()` on queries became `toBeInTheDocument()` / `not.toBeInTheDocument()` (Vitest browser mode's matchers) |
| D1 | Done: `render-app.ts` renders the standalone `AppComponent` with the app's own `appConfig` providers (`app.config.ts`) and the test fakes after them |
| D6 | Done: guards and the 401 interceptor are functions; the app exports its interceptor list (`appInterceptors`), and `renderApp` provides the HTTP client with that list plus the fake's interceptor last. An interceptor added to the app (E3) goes into `appInterceptors`, so tests run it without changes here |
| E1 | Done: the app calls `/api` (same origin); `API` in `fake-backend.ts` is `/api`, and the fake strips it, so paths in specs stay without it |
| E2 | Done: the session lives in `SessionService` (signals, persisted under the same `localStorage` keys). Owner decided: the `session` option still writes `localStorage` before the app starts, like a reload with a stored session, so worker flow tests also prove the service restores it; specs keep asserting storage contents after login, logout and a 401 |
| E3 | Done: `authTokenInterceptor` (first in `appInterceptors`) adds the bearer token to every `/api` request that is not marked public (`publicRequest()` context); a 401 ends the session for every request not marked public. Assert the token through `request.headers['Authorization']` (`undefined` for public requests) |
| E4 | Done: in-app navigation is router navigation (`url()`); `pageLoads` only for the payment redirects; `lazyRoutesLoaded` for `canMatch` on `admin` |
| E7b, E7c | Done: `viewportWidth` resizes the real test window for parts shown by media queries; the `windowWidth` option, which faked `window.innerWidth`, is gone with the last page that read it (E7c) |
