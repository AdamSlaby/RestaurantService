# restaurant-app

Angular 22 frontend of RestaurantService: the public pages (restaurant choice, menu, news, online order, reservation, contact) and the worker pages behind login (dashboard, orders, reservations, employees, invoices, supply, news, menu, restaurant, statistics). The Spring backend is in `../restaurantservice`.

Changes still planned on both sides, and the smoke test against the real backend, are in [`../ROADMAP.md`](../ROADMAP.md).

## Setup

- Node: the version in `.nvmrc` (`nvm use`).
- pnpm: pinned in `package.json` (`packageManager`); run `corepack enable` once.
- `pnpm install` installs the dependencies. `pnpm-workspace.yaml` lists which packages may run install scripts, holds back releases younger than 7 days, and makes `pnpm add` save exact versions; every dependency in `package.json` is pinned, so an update is always a deliberate edit.

## Commands

- `pnpm start`: dev server at `http://localhost:4200/`, reloads on change. The app calls the backend under `/api`; the dev server forwards those requests to the gateway at `http://localhost:9000` without the prefix (`proxy.conf.json`).
- `pnpm run build`: production build into `dist/restaurant-app/browser`.
- `pnpm run test:ci`: the whole suite once, with Vitest in headless Chromium (Angular's `unit-test` builder, Playwright); `CHROME_BIN` must point to a Chrome or Chromium executable.
- `pnpm exec ng test`: the suite in watch mode.
- `pnpm run format` / `format:check`: format with oxfmt (`.oxfmtrc.json`) or only check.
- `pnpm run lint` / `lint:fix`: ESLint through `ng lint` (`eslint.config.js`); every rule is an error.
- `pnpm run lint:styles`: stylelint on the SCSS files (`stylelint.config.mjs`).
- `pnpm run knip`: unused files, exports and dependencies (`knip.json`).
- `pnpm run typecheck`: the app and the specs through the compilers, templates included.
- `pnpm run check`: what CI runs, in order: format check, lint, style lint, knip, build, tests. CI runs `pnpm install --frozen-lockfile`, then this.

## Git hooks

`pnpm install` installs them (`prepare` runs `lefthook install`; the configuration is `lefthook.yml` at the repository root). They act only on frontend changes; backend-only commits and pushes skip every job.

- pre-commit: `eslint --fix` and oxfmt on the staged files (fixes are staged again, unstaged changes stay out), then knip.
- commit-msg: commitlint with the Conventional Commits rules (`commitlint.config.js`), for commits that touch `restaurant-app/` or the frontend's root files.
- pre-push: `pnpm run typecheck`; the tests run in CI.

The hooks load the Node version from `.nvmrc` through nvm when it is installed (`.lefthookrc`), so they work from any terminal or editor.

## Docker

`docker build .` builds the app in a Node stage and serves it with nginx on port 4200 (`nginx.conf`; unknown paths fall back to `index.html`). No local build is needed first.

nginx forwards `/api/…` to the backend gateway without the prefix (`nginx/default.conf.template`). Settings, as environment variables of the container:

- `API_GATEWAY`: the gateway's address as nginx inside the container reaches it, without a trailing slash. The default `http://localhost:9000` is the container itself, so either run it with `--network host` or pass the address, e.g. `docker run -p 4200:4200 -e API_GATEWAY=http://host.docker.internal:9000 …`. Requests reach the gateway without an `Origin` header, so its CORS rule does not apply to them, and bodies up to 6 MB pass (the backend's upload limit).
- `IMAGE_ORIGIN`: where the browser loads the backend's images from (the backend's `PUBLIC_URL`), allowed by the Content-Security-Policy; default `http://localhost:9000`. When the backend serves images under the app's own `/api`, the origin is the app's and this only needs to match it.

nginx compresses text files with gzip. Files with a content hash in the name are cached for a year; everything else (`index.html`, `assets/`) is revalidated on every request. Responses under `/api/` are passed on unchanged in both respects.

nginx sends a Content-Security-Policy: scripts, connections and fonts only from the app's origin, styles also inline (Angular's component styles), images from the app, `data:` and `IMAGE_ORIGIN`, no framing. The fonts' licences are served under `/licenses/fonts/`.

## Architecture

- **Angular 22, standalone, zoneless.** Every component is standalone and uses `OnPush`, Angular 22's default; there is no zone.js. Inputs, outputs, queries and state are signals; templates use the built-in control flow. Routes are in `app.routes.ts`, the worker pages are lazy-loaded under `/admin`, guarded by login and role.
- **State: NgRx SignalStore.** A page with data has a store next to it (`*.store.ts`, provided by the page); shared state lives in `src/app/store` (session, visitor, basket, notifications). Loading goes through `rxMethod` with `switchMap`; actions return whether they worked. The `signal-stores` skill (`.claude/skills/`) holds the approved shapes.
- **Forms: signal forms** (`@angular/forms/signals`), schema rules in `src/app/forms` (required and pattern, length caps, PESEL, the shared address schema), backend refusals placed by field through `serverErrors`. The `signal-forms` skill holds the approved shape.
- **HTTP.** Services in `src/app/service` call `/api`. The app holds no token: the login runs on Keycloak's page through the gateway (`/api/oauth2/authorization/keycloak`), the session is a cookie scripts cannot read, and `SessionStore.confirm()` asks the backend who is signed in when the worker area is entered. Angular sends the gateway's `XSRF-TOKEN` cookie back as a header with every write. Interceptors add `Accept-Language`, end the session on a 401 of an authenticated request, and show a toast for failed requests no page reports itself.
- **Languages: ngx-translate.** Texts are in `src/assets/i18n/pl.json` and `en.json`, keys `feature.component.element`, nested; a field's label, placeholder and messages are grouped under the field. Templates use the `translate` pipe with parameters, never glued strings; text built in TypeScript uses `translatedText()`. Form and store messages are keys too, and so are the backend's: a refusal is a map of field path to key (`errors.<subject>.<rule>`), a chart's title and axes are keys under `statistics.chart`. A key no language file has shows a general message (`UnknownKeyHandler`), so a new backend message needs its text here in the same release. Dates, times, amounts and weekday and month names follow the language through `Intl` (`localDate`, `zonedTime`, `money`, `day`, `month`; the datepicker and the calendar too). `LanguageService` holds the language (the visitor's choice, else the browser's, else Polish), the switcher is in the public header and the worker top bar. A test fails when a language file lacks a key or a parameter. To add a language: its JSON file, its entry in `LANGUAGE_SETTINGS` (`src/app/i18n/languages.ts`) and in the tests' `LANGUAGE_TEXTS`; the backend's part is in its README.
- **Styles.** Bootstrap 5.3 with the app's design tokens and typography roles in `src/styles`, sizes in `rem`, no inline styles; self-hosted fonts (`@fontsource`). `/styleguide` (development only) shows the components and tokens.
- **Tests.** Vitest in browser mode. Flow tests open a URL in the whole app with a fake backend (`src/testing/render-app.ts`) and find elements as users do (Testing Library); unit tests cover validators, pipes and utilities. Builders for test data are in `src/testing/builders`. The `writing-tests` skill holds the conventions, the mutation check and the screenshot tools for visual checks.
