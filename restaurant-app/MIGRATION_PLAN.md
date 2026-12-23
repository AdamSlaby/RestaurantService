# Migration plan: Angular 13 → 22, zoneless, Vitest, signal forms, code-quality tooling

This plan is written for the model implementing the migration. The owner reviews and commits after every step.
All version facts below were checked against the npm registry and the Angular 22.3 docs on 2026-12-08. Re-check anything marked **verify** before relying on it.

## 1. Working agreement

1. Do exactly one step at a time. A step is one row of a table in section 5, and it becomes exactly one commit.
2. For each step:
   1. Implement it.
   2. Run the checks listed in "Definition of done" (section 4).
   3. Report: what changed, what the checks printed, anything surprising, and the proposed commit message.
   4. **Stop and wait.** The owner reviews the diff and commits (or asks you to commit). Never start the next step on top of unreviewed work.
3. Commit messages follow Conventional Commits: `type(scope): summary`, imperative, lower case, no trailing period. Types used here: `build`, `chore`, `refactor`, `style`, `test`, `fix`, `feat`, `docs`. Mark behaviour changes users could notice with a `!` or a `BREAKING CHANGE:` footer.
4. Keep mechanical changes and hand-written changes in separate commits. A schematic's output is one commit; fixing what it missed is the next one. Formatting-only changes are always their own `style:` commit.
5. Commit size: aim for about 1000 changed lines or fewer per commit, not counting lockfiles. Before starting a step, estimate its size; if it will clearly go over, propose a split (by feature folder, public area versus worker area, or one schematic per commit) and use sub-steps such as D3a, D3b. Include `git diff --shortstat` in every report.
   - Hand-written commits must respect the limit.
   - Pure tool output may exceed it (formatter run, lint autofix, a schematic, a lockfile). Such a commit must contain nothing but the tool's output, and its message body must give the exact command, so the owner can reproduce the diff instead of reading it.
6. Do not change behaviour inside a `build`, `style` or `refactor` step. If you find a bug, report it and fix it in its own `fix:` step.
7. Do not use `--force` or `--legacy-peer-deps` unless a step says so. If a peer conflict appears, stop and report it.
8. The UI text is Polish. Leave it as it is.
9. Work on the branch `migration/angular-22`, created from `master` in step 0.1. Never commit to `master`.
10. Package manager: `npm` until step A6, `pnpm` from then on. Where this plan says `npx`, use `pnpm exec` after A6.
11. Tests are the safety net. They are written first (phase 0) and must stay green after every later step. If a step breaks a test, decide whether the test or the code is wrong and say which in the report; never delete or skip a test to get a step through.
12. Progress is tracked in `MIGRATION_PROGRESS.md` next to this file. A session keeps no memory of the previous one, so this file is the only hand-over. At the start of every session read this plan and the progress file, run `git log --oneline -15` and `git status`, and continue from the first step not marked done. At the end of every step add one line to the progress file, in the same commit: step id, date, commit subject, and anything decided or verified during the step (a resolved **verify**, a version chosen, a bug found and left for later).
13. Only `restaurant-app/` is in scope. The backend in `../restaurantservice` is read-only reference; if a step turns out to need a backend change, stop and report.

## 2. Starting point

| Area | Current state |
|---|---|
| Framework | Angular 13.3, TypeScript 4.5, RxJS 7.5, zone.js 0.11, builder `@angular-devkit/build-angular:browser` |
| Structure | One `AppModule` declaring everything, one eager `AppRoutingModule` (225 lines), no lazy loading, no standalone, no signals, no `OnPush` |
| Size | 160 TS files, 38 components, 17 services, 4 class guards, 1 class interceptor, 4 pipes, 1 directive |
| Tests | Karma + Jasmine, a single spec (`app.component.spec.ts`) that still asserts the CLI starter page, so it most likely fails. No Chrome is known to be installed in WSL for Karma |
| Forms | 12 components use `FormBuilder`; 91 `formControlName` bindings; 90 `ngModel` bindings (mostly filters); no `FormArray`; 2 custom validators (`pesel-validator.ts`, `min-date-validator.ts`) |
| Lint/format | None |
| Backend | Spring services in `../restaurantservice`; the app calls `http://localhost:9000`, hard-coded in `GeneralService.BASE_URL` |
| Environment | **Node is not installed inside WSL.** Only the Windows `npm` is on `PATH`; do not use it. There is no `node_modules`. |
| Repository | The git root is the parent folder (`RestaurantService/`), which also holds the Java backend. Everything installed at git level (hooks, `.git-blame-ignore-revs`, commitlint) lives at or is installed into the root but must act only on `restaurant-app/` files; commitlint applies to every commit in the repository. The remote is on GitHub; there is no CI yet (added in step 0.9) |
| Deploy | `Dockerfile` copies a prebuilt `dist/restaurant-app` into `nginx:1.17.1-alpine` |

### Code problems already identified

These drive phase E. Counts come from grep, so treat them as approximate.

| Problem | Evidence |
|---|---|
| The `Authorization` header is built by hand in every service method | 61 × `localStorage.getItem('accessToken')` |
| Session state is read straight from `localStorage` all over the app | 97 uses in 28 files (`accessToken`, `restaurantId`, `role`, `employeeId`, `fullName`, `refreshToken`) |
| Subscriptions are never cleaned up and use the deprecated `subscribe(next, error)` form | 105 `.subscribe(` in 30 files, 0 `unsubscribe`, 1 `async` pipe |
| Change detection is forced by hand | `ChangeDetectorRef.detectChanges()` in 7 components, about 20 `setTimeout` calls, `NgZone.run` in `statistic.component.ts` |
| Weak typing | 127 × `: any` in 44 files |
| DOM access from components | `document.getElementById`, `window.innerHeight` plus `@HostListener('window:resize')` to compute layout heights |
| Navigation by full page reload | `location.replace('/login')` in guards and the interceptor, `location.assign('/admin')` after login |
| Oversized templates | `invoice-form` 625 lines, `order-info` 508, `employee-info` 480, `menu-page` 438 |
| Leftovers | 15 `console.log`, `lodash` installed but never imported, stale spec, `if/else` without braces, mixed quotes |

## 3. Dependency compatibility with Angular 22

Every dependency has a release that supports Angular 22. Nothing has to be replaced.

| Package | Now | Target | Notes |
|---|---|---|---|
| `@angular/*`, `@angular/cdk` | 13.3 | 22.3.x | Node `^22.22.3 \|\| ^24.15.0 \|\| >=26`; TypeScript `>=6.0 <6.1` (TypeScript 7 is **not** supported) |
| `@ng-bootstrap/ng-bootstrap` | 12.0 | 21.0.0 | One major per Angular major: ng-bootstrap N−1 pairs with Angular N. Needs `@angular/localize` and `@popperjs/core ^2.11.8` |
| `@fortawesome/angular-fontawesome` | 0.10 | 5.1.0 | See the per-step table for intermediate versions |
| `@fullcalendar/angular` + plugins | 5.11 | 6.1.22 | 5.x stops at Angular 14. 6.1.22 supports Angular 12–22. 7.1.5 also supports 22 but is a larger rewrite (new `fullcalendar` package, `temporal-polyfill`); treat 7 as an optional later step |
| `@swimlane/ngx-charts` | 20.1 | 25.0.4 | Still has peers on `@angular/animations` and `@angular/platform-browser-dynamic`, both deprecated in 22. Keep them installed while ngx-charts needs them |
| `bootstrap` | 5.1 | 5.3.x | Expect Sass deprecation warnings to change |
| `rxjs` | 7.5 | 7.8.x | |
| `zone.js` | 0.11 | removed in phase F | Angular 22 accepts 0.15/0.16 until then |
| `lodash` | 4.17 | remove | Not imported anywhere |
| `esbuild`, `@types/d3-*`, `libphonenumber-js` | | let knip decide | `libphonenumber-js` is used by `phone.pipe.ts` |

### Test tooling compatibility

| Tool | Works with Angular 13? | Decision |
|---|---|---|
| Angular Testing Library (`@testing-library/angular`) | Yes: 11.0.4 supports Angular 13 | Use from phase 0. It has to be bumped along with Angular: 11.0.4 (Angular 13), 12.3.0 (14), 13.4.0 (15), 14.5.1 (16), 17.4.0 (17–19), 18.1.1 (20), 19.6.0 (21–22). From 17.x it needs `@testing-library/dom` 10 (Node 18+) as a peer; before that use `@testing-library/dom` 8.20.1 |
| `@testing-library/user-event` | Yes: 14.x runs on Node 12+ | Use from phase 0 |
| Vitest (C1: browser mode, see C1) | **No.** Angular's own Vitest builder needs the `application` build system (Angular 20+), and `@analogjs/vitest-angular` needs Angular CLI 15+ at the earliest | Phase 0 tests run on the existing Karma + Jasmine runner, which the CLI supports through every major up to 22. The runner is swapped for Vitest in phase C with the official schematic |
| `@testing-library/jest-dom` matchers | Not on Jasmine | Add in phase C. Until then assert with plain `expect` and with queries that throw (`getByRole`, `findByText`) |

Tooling versions (latest on 2026-12-08): `pnpm` 12.x (**verify** its Node requirement; 11.x needs Node 22.13+), `lefthook` 2.3, `@commitlint/cli` 21.3 (Node 22.12+), `eslint` 10.16, `angular-eslint` 22.8, `typescript-eslint` 8.75 (supports TypeScript `<6.1`), `@stylistic/eslint-plugin` 6.1, `eslint-plugin-unused-imports` 4.4, `eslint-plugin-simple-import-sort` 14.0, `oxfmt` 0.82 (pre-1.0, so pin the exact version), `knip` 6.53, `vitest` 5.1, `jsdom` 31.

Rechecked on 2026-12-16 for phase B, newest versions past the 7-day release age, pinned exactly like the owner's reference project: `oxfmt` 0.82.0, `eslint` 10.16.0, `@eslint/js` 10.0.1, `angular-eslint` and `@angular-eslint/builder` 22.8.0, `typescript-eslint` 8.75.0, `@stylistic/eslint-plugin` 6.1.0, `eslint-plugin-unused-imports` 4.4.1, `knip` 6.55.0. `eslint-plugin-simple-import-sort` is not needed (oxfmt sorts imports).

## 4. Definition of done for every step

Run what exists at that point in the plan and paste the results into the report:

1. `npx ng build` (production configuration) succeeds with no new warnings.
2. `npx ng test --watch=false --browsers=ChromeHeadless` passes (from step 0.2 onwards; the runner flags change at C1).
3. `npm run lint`, `npm run format:check`, `npm run knip` pass (from phase B onwards).
4. `git status` contains only files that belong to the step.
5. List the smoke-test areas the owner should click through. Default list: restaurant selection, menu, order with basket and order form, reservation, contact, login, dashboard, employees, employee info with schedule calendar, news, menu management, orders, supply, invoices, statistics charts, logout. The backend has to be running for this; you cannot verify it yourself, so say so.

## 5. Steps

### Phase 0: prerequisites and tests first

Goal: before any upgrade, pin down today's behaviour with tests written from the user's point of view, plus unit tests for pure logic. These tests then guard every later step.

Section 9 defines what a good test is here and how each test is proven to work. Read it before writing the first test. Steps 0.4 and 0.5 are **reference steps**: they produce the examples every later test copies, so they get the most careful review, and no further test step starts until the owner has approved them.

Rules for these tests, so they survive nine Angular majors and the later switch to Vitest:

- Render through Angular Testing Library and find elements the way a user does: `getByRole`, `getByLabelText`, `getByText`. Interact with `userEvent`. Do not reach into component instances or private fields.
- Fake the backend at the HTTP layer with `HttpClientTestingModule`/`HttpTestingController`, not by mocking services. Reason: phase E rewrites every service (auth header moves to an interceptor, session and base URL move out) and phase F may replace service methods with resources. A mocked service would hide a wrong URL, body or missing token, and every mock would have to be rewritten when the service API changes. With HTTP-level fakes the flow tests cover the services as a side effect.
- Do not write separate tests for services that only forward calls to the backend; the flow tests already exercise them. Services with logic of their own (`BasketService`) get unit tests.
- Keep the HTTP faking readable: put helpers in `src/testing` (for example `respondTo(method, urlPart, body)`), so a test reads as user steps, not as HTTP plumbing.
- Put all setup in one helper, `src/testing/render-app.ts` (declarations, imports, router, HTTP testing, `localStorage` reset). The standalone migration (D1) and each Testing Library bump then change one file instead of every spec.
- Keep runner-specific code to a minimum: `describe`/`it`/`expect` and simple spies only. No `fakeAsync` unless unavoidable, no Jasmine clock, no custom matchers.
- Tests describe current behaviour. If current behaviour looks like a bug, write the test for what the app does today, mark it with a `// BUG?` comment, and list it in the report. Do not fix it in this phase.
- If an element cannot be found by role or label because the markup lacks a label, add the missing `for`/`aria-label` in a separate `fix(a11y):` commit rather than using test ids.

| Step | Work | Commit |
|---|---|---|
| 0.1 | Create the branch `migration/angular-22`. Commit this plan and an empty `MIGRATION_PROGRESS.md` as the first commit (`docs: add angular 22 migration plan`). Install a Node version manager inside WSL (`fnm` or `nvm`) and Node 16, 18 and 22 (22.22.3 or newer). Install a headless Chrome for Karma and set `CHROME_BIN`. With Node 16: `npm ci`, `npx ng build`. Record the baseline: build output size and warnings. No repo change except, if needed, a lockfile refresh | `chore: refresh lockfile` only if it changed |
| 0.2 | Remove `lodash`. Replace the stale assertions in `app.component.spec.ts` with one honest "creates the app" test. Add a `ChromeHeadlessNoSandbox` launcher to `karma.conf.js` and a `test:ci` script. `ng test` must run green from here on | `test: make the karma suite runnable headless` |
| 0.3 | Guards, the interceptor and the login page call `location.replace`/`location.assign`, and the order form sets `window.location.href` to the PayPal/PayU link returned by the backend, which would reload the Karma page and kill the run. Move those calls behind one small injectable (`PageNavigation`) with no behaviour change, so tests can substitute it | `refactor: wrap full-page navigation in an injectable` |
| 0.4 | **Reference step for unit tests.** Unit tests for pure logic: `validators/*`, `pipe/*`, `utility/*`, `adapter/*`, `BasketService` | `test: cover validators, pipes, utilities and basket service` |
| 0.5 | **Reference step for flow tests.** Add `@testing-library/angular` 11.0.4, `@testing-library/dom` 8.20.1, `@testing-library/user-event` 14.x and the `render-app.ts` helper. First flow as the reference for the rest: login (required-field validation, successful login stores the session and navigates, backend error is shown). After the owner approves, add the flow test conventions to the `writing-tests` skill (`.claude/skills/writing-tests`, created after step 0.4 with the unit test conventions and the mutation check script) as `references/flow-tests.md`, with the approved tests written out as examples (no paths to spec files, which move during the migration), so every later session starts from them | `test: add angular testing library and login flow tests` |
| 0.6 | Public flows, one commit each: restaurant selection; menu browsing; order (add to basket, change quantities, order form validation, submit, and for online payment only that the app redirects to the link the backend returned; the payment providers themselves cannot be tested here); reservation (date step, customer step, validation, submit); contact form; news list and detail; main page (best dishes from the backend, links to the other public pages; added by the owner on 2026-12-10) | `test(order): cover the ordering flow` etc. |
| 0.7 | Worker flows, one commit each: navigation and role-based menu; employees list with filters and sorting; employee info form and schedule; news form; menu management; orders list and order info; supply; restaurant form; invoices list and invoice form; statistics filters (assert the request and that a chart container renders, not the SVG) | `test(invoices): cover invoice list and form` etc. |
| 0.8 | Guards (each role and the unauthenticated case) and the 401 interceptor path. In one worker flow test, assert that requests carry the bearer token, so step E3 is covered | `test: cover guards and the 401 interceptor` |
| 0.9 | CI with GitHub Actions (the remote is on GitHub). Add `.github/workflows/frontend.yml` at the git root: runs on pushes and pull requests that touch `restaurant-app/**`, `working-directory: restaurant-app`, Node version read from `restaurant-app/.nvmrc` (add that file here, set to the Node 16 version in use), dependency cache, then `npm ci`, production build and the headless test run. The hosted Ubuntu runner already has Chrome. Use only actions published by GitHub (`actions/checkout`, `actions/setup-node`), pinned to a major version, with `permissions: contents: read`. The owner has to push the branch to see the first run | `ci: build and test the frontend on github actions` |

The workflow is kept in step with the plan: whenever a step changes the Node version (A3, A6), the package manager (A6), or the commands that count as passing (B6, C2, H3), update `.nvmrc` and the workflow in that same commit. From 0.9 on, a step is done only when CI is green on the pushed commit as well.

Every form must have at least: one test per validation rule that blocks submit, one successful submit asserting the request body, and one backend-error case. Those are the tests phase G relies on.

### Phase A: upgrade Angular one major at a time

`ng update` supports only one major per run, and each release only ships the migrations for its own major. Do not skip versions.

For each row: switch Node, run `npx ng update @angular/core@N @angular/cli@N`, then `npx ng update @angular/cdk@N`, then install the listed library versions, then build. Read the notes for that version on `https://angular.dev/update-guide` (13.0 → 22.0, "medium" complexity is enough). Confirm library versions with `npm view <pkg>@<version> peerDependencies` before installing. Bump `@testing-library/angular` in the same step, using the versions in section 3 (and `@testing-library/dom` to 10.x at A5). The whole test suite must pass before the step is reported.

| Step | Angular | Node | TypeScript | ng-bootstrap | angular-fontawesome | ngx-charts | Things to expect | Commit |
|---|---|---|---|---|---|---|---|---|
| A1 | 14 | 16 | 4.6–4.8 | 13.1.1 | 0.11.1 | 20.5.0 | Typed-forms migration renames to `UntypedFormBuilder` etc. Accept it; phase G removes these. ngx-charts 20.5 needs `@types/d3-shape` 3.x as a dev dependency | `build: upgrade to angular 14` |
| A2 | 13 | 16 | | | | | **Done before A1** (owner, 2026-12-16): FullCalendar 5 imports its CSS from its JavaScript, which Angular 14's build rejects (`Module parse failed` in `@fullcalendar/common/main.css`), and 6.1.22 supports Angular 12–22. FullCalendar 5 → 6.1.22. `FullCalendarModule.registerPlugins` is gone; pass `plugins` in the calendar options. Check the v6 upgrade guide for CSS changes | `build: upgrade fullcalendar to v6` |
| A3 | 15 | 18 | 4.8–4.9 | 14.2.0 | 0.12.1 | 20.5.0 | `test.ts` and polyfill handling simplify | `build: upgrade to angular 15` |
| A4 | 16 | 18 | 4.9–5.1 | 15.1.2 | 0.13.0 | 20.5.0 | | `build: upgrade to angular 16` |
| A5 | 17 | 18 | 5.2–5.4 | 16.0.0 | 0.14.1 | 21.1.3 | Decline the optional control-flow and application-builder migrations for now; they have their own steps. ng-bootstrap 16 removes `<ngb-accordion>`/`<ngb-panel>` (the menu page moves to the `ngbAccordion` directives); `@testing-library/dom` 10 no longer counts ng-bootstrap's pagination `<a href="">` as a link (shared `src/testing/pagination.ts`) | `build: upgrade to angular 17` |
| A6 | 17 | 22 | | | | | Switch Node 18 → 22 and `npm` → `pnpm`: enable corepack, pin pnpm with the `packageManager` field, run `pnpm import` so the resolved versions carry over from `package-lock.json`, delete `package-lock.json`, set `cli.packageManager` to `pnpm` in `angular.json`. pnpm does not hoist, so imports of packages that are not declared will now fail: declare them (for example `@fullcalendar/core`, which the code imports) . Add `pnpm-workspace.yaml` settings for supply-chain safety: allow-list of packages permitted to run install scripts, a minimum release age for new versions, strict peer dependencies (**verify** the exact setting names for the pinned pnpm version). Update README and `Dockerfile` if they mention npm | `build: switch to pnpm and node 22` |
| A7 | 18 | 22 | 5.4–5.5 | 17.0.1 | 0.15.0 | 22.0.0 | `HttpClientModule` is replaced by `provideHttpClient(withInterceptorsFromDi())` | `build: upgrade to angular 18` |
| A8 | 19 | 22 | 5.5–5.8 | 18.0.0 | 1.0.0 | 23.1.0 | Migration adds `standalone: false` to every declaration. Expected | `build: upgrade to angular 19` |
| A9 | 20 | 22 | 5.8–5.9 | 19.0.1 | 3.0.0 | 24.0.2 | angular-fontawesome 3 brings Font Awesome 7 (core and icon sets 7.x): redesigned glyphs, fixed-width icons by default (owner chose 3.0.0 over 2.0.1, which stays on Font Awesome 6). ng-bootstrap 19 moves the pagination's `aria-current` from the list item to the page link | `build: upgrade to angular 20` |
| A10 | 20 | 22 | | | | | Replace webpack with the esbuild-based `application` builder (`pnpm exec ng update @angular/cli --name use-application-builder`), ending on `@angular/build`. Done here rather than at 22 so the remaining upgrades build faster and so builder problems are not mixed with a version upgrade. Switch the `test` target to `@angular/build:karma` so Karma uses the same builder (**verify** the builder name for Angular 20). Compare bundle size and build time with the baseline from 0.1 and report both. Delete `polyfills.ts` (keep `zone.js` and `@angular/localize/init` in the `polyfills` array of `angular.json`), `.browserslistrc` if obsolete. Output moves to `dist/restaurant-app/browser`: **update the `Dockerfile` COPY path** and bump the nginx image. Silence Dart Sass's `import` deprecation (`stylePreprocessorOptions.sass.silenceDeprecations`; the webpack builder has no such option): Bootstrap 5 can only be loaded with `@import`, the five warnings have shown since A8 | `build: switch to the application builder` |
| A11 | 21 | 22 | 5.9 | 20.0.0 | 4.0.0 | 24.0.2 | Zoneless becomes the default. The app must keep zone.js for now: make sure `provideZoneChangeDetection()` is present after the update (verified at A11: the core migration adds it to `main.ts`). The core migrations also convert `*ngIf`/`*ngFor` to `@if`/`@for`; reverted at A11, control flow keeps its own step | `build: upgrade to angular 21` |
| A12 | 22 | 22 | 6.0 | 21.0.0 | 5.1.0 | 25.0.4 | Also bump `bootstrap` 5.3, `rxjs` 7.8, `@popperjs/core` 2.11.8, FullCalendar 6.1.22 | `build: upgrade to angular 22` |
| A13 | 22 | 22 | | | | | Modernise `tsconfig*.json` to match a fresh `ng new` on 22 (`moduleResolution: bundler`, `target`/`module` ES2022, drop `downlevelIteration`, etc.). Set `engines` in `package.json` to match `.nvmrc`. Update the README | `build: align tsconfig and node version with angular 22` |
| A14 | 22 | 24 | | | | | Owner decided (2026-12-16): Node 22 reaches end of life in April 2027, Node 24 is supported until April 2028 and Angular 22 supports `^24.15.0`. Switch `.nvmrc` to the newest installed 24.x (24.24.0 on 2026-12-16), `engines.node` to `>=24.15.0 <25`, `@types/node` to the 24.x line (check its TypeScript floor against 6.0); CI reads `.nvmrc`. Run the suite in the three timezones and CI's commands in a clean copy | `build: switch to node 24` |

### Phase B: code-quality tooling

Adding the tooling now means every later refactor is written in the final style. Rules that cannot be auto-fixed start as `warn` and are raised to `error` in step J1.

The owner has an Angular 22 project already set up with this tooling (its location is in Claude's memory, "phase B reference project"): take `eslint.config.js`, `.oxfmtrc.json` and `.editorconfig` from it, compare them with section 6 and show the owner any differences before adopting them. Compared at B1; section 6 holds the result.

From phase B on, `lint`, `format:check` and `knip` are part of the definition of done and of CI. Each check joins the CI workflow in the first commit in which it passes (owner, B1): `format:check` in the commit after B2, `lint` in the commit after B4, `knip` in B5. Before that the report states each check's result.

| Step | Work | Commit |
|---|---|---|
| B1 | Add `oxfmt` (exact version) with a config file and `.editorconfig` alignment. Scripts: `format`, `format:check`. **Verify** in the oxfmt docs for the pinned version: (a) whether it formats Angular HTML templates correctly, including `@if`/`@for`; if not, exclude `*.html`; (b) whether it has built-in import sorting. Config only, no reformatting yet | `build: add oxfmt` |
| B2 | Run the formatter over the whole repo. Nothing else in this commit. This is the largest diff of the migration (nearly every file) and is meant to be verified by re-running the command, not read. Add the commit hash to a new `.git-blame-ignore-revs` at the git root in the following step | `style: format codebase with oxfmt` |
| B3 | Add ESLint 10 flat config (`eslint.config.js`) with `angular-eslint`, `typescript-eslint` (type-aware), `@stylistic/eslint-plugin`, `eslint-plugin-unused-imports`, and an import sorter. Rules are in section 6. Scripts: `lint`, `lint:fix`. Wire `ng lint` | `build: add eslint with angular and stylistic rules` |
| B4 | Run `eslint --fix` and commit only the automatic fixes (curly braces, blank lines, unused imports, `prefer-const`, self-closing tags, the presets' type-syntax fixes; import order is oxfmt's). `--fix` also applies fixes of `warn` rules; check that none changes behaviour | `style: apply eslint autofixes` |
| B4a | Owner, B4: switch to Angular 22's solution-style tsconfig layout. Root `tsconfig.json` holds only the shared options, `"files": []` and `references` to `tsconfig.app.json` and `tsconfig.spec.json`, as `ng new` 22 creates it (read the templates in `@schematics/angular`). Then let typed linting use the project service (`projectService: true`, as in the owner's reference project) instead of the explicit project list, so editors and ESLint both see the spec types (TypeScript 6 loads no `@types` by default). Check that the build output and the test run are unchanged | `build: use a solution-style tsconfig` |
| B5 | Add `knip` with its Angular plugin and a `knip` script. Remove what it reports: unused files, exports, dependencies and types. Review each removal; models that mirror backend DTOs may be unused by mistake rather than by design, so list them in the report instead of deleting silently | `chore: add knip and remove dead code` |
| B6 | Add an aggregate script `check` = format:check + lint + knip + build + test, and make the CI workflow run it | `build: add check script and run it in ci` |
| B7 | Git hooks with `lefthook` (owner, B7: pre-push runs only the type check, the tests stay in CI; the root `lefthook.yml` may only affect frontend commits, so commit message linting is limited to them). The git root is the parent folder: configure lefthook so the hooks install into the root `.git` and run inside `restaurant-app/` only when files under it are staged, so backend-only commits are not blocked by frontend checks (commit message linting still applies to all commits). `pre-commit`: oxfmt and `eslint --fix` on staged files only (re-stage fixes), then `knip`. `commit-msg`: `commitlint` with `@commitlint/config-conventional`. `pre-push`: type-check and the test suite. Install the hooks from a `prepare` script so a fresh clone or worktree gets them. The hook must fail the commit on any error; do not add a bypass | `build: add pre-commit, commit-msg and pre-push hooks` |

Owner, after B7: lint warnings that no later step clears and that are cheap and independent are cleared now, one commit each (B8a–B8d); the rest go to F4.

| Step | Work | Commit |
|---|---|---|
| B8a | Unused variables (`unused-imports/no-unused-vars`, 50): drop unused callback and method parameters, `catch` bindings, `$event` of `HostListener`s; `ignoreRestSiblings` for `{ omitted, ...rest }` | `refactor: remove unused variables and parameters` |
| B8b | Empty functions and lifecycle methods (`no-empty-function`, `no-empty-lifecycle-method`, 43) | `refactor: remove empty functions and lifecycle methods` |
| B8c | `eqeqeq` (5): strict comparisons, checking each operand's type so no comparison changes its result | `refactor: use strict equality` |
| B8d | Template accessibility (`click-events-have-key-events`, `interactive-supports-focus`, `label-has-associated-control`, 23): keyboard access and labels, look unchanged, proven with the visual check | `fix(a11y): …` |

### Phase C: Vitest

By now the suite from phase 0 exists and has been carried through every upgrade, so this phase only swaps the runner.

Fake timers (owner, A11): flow tests run on fake timers by default (`vi.useFakeTimers()` with user-event's `advanceTimers`), not real time. `renderApp` and `FakeBackend` drive the clock themselves, so `settled()` becomes "run the timers until every reply is processed" instead of polling `waitFor` every 50 ms, and the app's own timers (100 ms scroll and focus timers, reply delays) cost no wall time. Specs should barely change. Measure a full run before and after and report both; the skill's rule against fake clocks (written for Jasmine's `jasmine.clock()`) changes with this step.

| Step | Work | Commit |
|---|---|---|
| C1 | Done (see the progress file): Vitest through `@angular/build:unit-test` in **browser mode** (headless Chromium via `@vitest/browser-playwright`, executable from `CHROME_BIN`, viewport 785 × 600), Karma, Jasmine and `src/test.ts` removed, global `afterEach` in `src/test-setup.ts`, the refactor schematic run. Owner decided at C1: browser mode instead of jsdom (jsdom has no layout and no global CSS: FullCalendar kept events hidden, CSS-hidden elements counted as visible, so visibility tests went quiet), and C2 folded into C1 so the switch arrives green (option a) | `test: migrate from karma to vitest` |
| C1b | Done (see the progress file): `src/testing/fake-backend.ts` on msw 3 (owner chose 3 over the plan's 2) behind the same interface; msw answers in the page through `defineNetwork` with an `XMLHttpRequest` interceptor (`msw/experimental`), not a service worker. Still open from this row: review the mutation-check sampling (`writing-tests` skill, `references/mutation-check.md`) now that the suite takes about a minute; then fake timers in flow tests (see above) as their own step | `test: fake the backend with msw` |
| C1c | Done (see the progress file): flow tests on fake timers by default, as described above; user-event without pauses (`delay: null`); `settled()` drives the clock and also waits for navigations; tests that cannot use fake timers are listed in the progress file | `test: run flow tests on fake timers` |
| C3 | Done (see the progress file): DOM matchers from Vitest browser mode (jest-dom compatible, built in; `@testing-library/jest-dom` itself does not load in the browser), types through `vitest/browser` in `tsconfig.spec.json`; null checks on queries became `toBeInTheDocument()`/`not.toBeInTheDocument()`, DOM property reads `toBeDisabled()`/`toHaveValue()` | `test: use jest-dom matchers` |

### Phase D: modern Angular structure

Use the official schematics (`https://angular.dev/reference/migrations`). Run the formatter and `lint:fix` after each one, inside the same commit.

| Step | Work | Commit |
|---|---|---|
| D1 | Tests: update `render-app.ts` for standalone bootstrapping in this same step. Standalone migration, all three passes (`ng g @angular/core:standalone`): convert declarations, remove `AppModule`, switch to `bootstrapApplication`. Result: `app.config.ts` with `provideRouter`, `provideHttpClient`, `LOCALE_ID`; `app.routes.ts`. Check that `pl-PL` locale data is registered | `refactor: migrate to standalone components` |
| D2 | Replace `NgbModule`, `CommonModule`, `FontAwesomeModule`, `NgxChartsModule` blanket imports with the specific standalone imports each component uses (`common-to-standalone` schematic helps for `CommonModule`) | `refactor: import only used directives per component` |
| D3 | Control flow schematic: `*ngIf`/`*ngFor` → `@if`/`@for` (about 560 occurrences in about 4800 template lines, and re-indentation touches most of them). Run it per folder with the schematic's `path` option and commit in chunks: D3a public pages, D3b and D3c worker pages split roughly in half. Tool output only. Tell the owner to review with whitespace ignored (`git diff -w`) | `refactor(user-pages): migrate templates to built-in control flow` etc. |
| D3d | Hand-written follow-up: review every `@for` `track` expression and use an id, not `$index`, where the entity has one | `refactor: track list items by id` |
| D4 | One commit per schematic: D4a `inject()`, D4b self-closing tags, D4c `ngClass`/`ngStyle` to class/style bindings | `refactor: use inject for dependency injection` etc. |
| D5 | Signal inputs, outputs and queries schematics (21 `@Input`, 6 `@Output`, 9 `@ViewChild`) | `refactor: migrate to signal inputs, outputs and queries` |
| D6 | Convert the 4 class guards to `CanActivateFn` and the interceptor to `HttpInterceptorFn` (`withInterceptors`). No behaviour change yet | `refactor: use functional guards and interceptor` |
| D7 | Split routes into a public area and a worker (`/admin`) area and lazy-load the worker area and the heavy pages (statistics with ngx-charts, employee info with FullCalendar). The `route-lazy-loading` schematic does the mechanical part | `refactor: lazy load worker area routes` |
| D8 | Owner, E6a: run after E6. `@Injectable({ providedIn: 'root' })` → Angular 22's `@Service()` with the `service-migration` schematic, then `format` and `lint:fix`. Tool output only; new code uses `@Service()` from E6a on | `refactor: use the service decorator for services` |

### Phase E: fix the design problems

Each step here is hand-written and touches behaviour-sensitive code. Keep them small. Write or extend tests in the same step.

| Step | Work | Commit |
|---|---|---|
| E1 | Stop hard-coding `http://localhost:9000`. Call the backend through a same-origin `/api` prefix: add `proxy.conf.json` (`/api` → `http://localhost:9000`, with the `/api` prefix stripped), register it as `proxyConfig` on the `serve` target, and make the base URL `/api` (one constant or `InjectionToken`; delete `GeneralService`). Add the matching `location /api/ { proxy_pass …; }` to `nginx.conf`, with the gateway address as a variable the owner sets. The prefix is required: the gateway routes `/menu`, `/order`, `/news` and `/restaurant` have the same paths as frontend routes, so proxying them unprefixed would break page refresh on those routes. No backend change is needed; the gateway's CORS rule for `http://localhost:4200` simply stops being used. Update the test helpers' URL matching in the same step | `build: call the backend through an /api proxy` |
| E2 | Add a `SessionService` (signals: token, refresh token, role, employee id, full name, restaurant id; persisted to `localStorage` in one place). Replace all direct `localStorage` access. The chosen restaurant, today `chosenRestaurantId()` in `utility/chosen-restaurant.ts` (null for an admin's "Wszystkie"), becomes the service's `chosenRestaurant` signal | `refactor: centralise session state in a session service` |
| E3 | Add an auth interceptor that attaches the bearer token. Delete the 61 hand-built headers. Make sure public endpoints that were called without a token still are | `refactor: attach auth token in an interceptor` |
| E4 | Replace `location.replace`/`location.assign` with router navigation (`UrlTree` from guards, `Router.navigate` elsewhere). The full reload currently resets all in-memory state, so check that login, logout and the 401 path still clear everything. Also (owner, D7): `canMatch` on the lazy `admin` route (logged in, otherwise `UrlTree('/login')`), so the worker chunk is downloaded only after login; the per-page role checks stay in each child's `canActivate`. Not earlier: a `canMatch` that returns `false` lets `**` match, so with today's full-page redirect the 404 page would flash before the reload. Extend the test for someone not logged in to check that no worker chunk was requested. This changes behaviour: flag it in the report | `fix: navigate with the router instead of reloading the page` |
| E5 | Replace `any` with real types, starting with services and models, then components (127 occurrences). `Chart.series` is `any[]`; the backend sends `ChartData {name, value}` (an unused copy of that type was removed at B5). Raise `no-explicit-any` to `error` | `refactor: remove any types` |
| E5d | Owner, E5b2: gather the date conversions in `DateUtility` (the employee page's `calendarDay`, `convertNgbDateToDate`, `convertNgbDateTimeToDate`, and the same logic repeated in the datepicker adapters and the reservation pages), with unit tests in the existing style. No behaviour change | `refactor: gather date conversions in DateUtility` |
| E6 | Remove `console.log`, switch error handling to one shared approach (owner to decide: toast or inline message) | `refactor: unify error handling` |
| E6a | Done (see the progress file): a global `errorNotificationInterceptor` shows a toast for any failed load and for a change failing with 5xx or a network error; 4xx changes are left to their forms, 401 to the session interceptor; services mark requests whose method misleads (`loadRequest()`, `actionRequest()`) | `feat: tell the user when data cannot be loaded or saved` |
| E6b | Public pages: on 5xx or a network error only the toast (no "Formularz zawiera błędy", the payment message only for 4xx); inline messages only from the backend's 4xx field errors; no crash on an error without a body. Tests per page | `fix: show public form errors once and survive errors without a body` |
| E6c | Worker pages: actions started from a dialog and logout show every failure inside the dialog and are marked (`errorsShownByPage()`) so the interceptor skips them (a toast behind an open dialog is not announced); the same form fixes; tests | `fix: show worker page errors once, dialogs inside the dialog` |
| E6d | Remove the remaining `console` calls in components | `refactor: remove console calls` |
| E7 | Replace DOM measuring (`getElementById`, `window.innerHeight`, resize listeners computing `sectionHeight`) with CSS layout (flex/grid, `min-height: 100dvh`) or `viewChild` where JS is truly needed | `refactor: replace manual layout measuring with css` |
| E7a | Owner split E7 (survey 2026-12-18). Login page height and order basket height in CSS; drop the last-item border code of the order list and the news feed, which never had an effect. Visual check | `refactor: size the login page and the basket with css` |
| E7b | Worker shell (`main-nav`): content height, the menu labels' common width (measured 500 ms after start), the collapse by window width, in CSS. Visual check | `refactor(nav): lay out the worker shell with css` |
| E7c | What is shown by window width in CSS media queries (owner chose this over a `matchMedia` signal): the order page's basket panel or button, the menu's section dots; flow tests resize the test window instead of faking `innerWidth`. Then enable `@angular-eslint/prefer-host-metadata-property` as `error` (owner, E7b: `host` metadata instead of `@HostListener`/`@HostBinding`) | `refactor: show width-dependent parts with media queries` |
| E7d | Skipped (owner): fragment scrolling through the router and the menu's scroll tracking with `IntersectionObserver` measure no layout; maybe at the end of the migration. Chart sizing stays in F2 | none |
| E8 | Split the four oversized templates/components into child components: `invoice-form`, `order-info`, `employee-info`, `menu-page`. One commit per component | `refactor(invoice): split invoice form into smaller components` etc. |

### Phase F: zoneless

Angular 22 is zoneless by default; the app is only zone-based because `provideZoneChangeDetection()` was kept in A11. A component is safe without zones when everything its template reads is a signal (or comes through `async`/inputs) and nothing relies on `setTimeout` or `detectChanges` to refresh the view.

State management: no store library by default. The app has four pieces of shared client state (session, basket, selected restaurant, language); each is a small injectable service that exposes read-only signals and a few methods that change them. Everything else is server data owned by one page: filter, page and sort signals feeding `httpResource`/`rxResource`, which already provide value, loading and error state. Components never hold shared state themselves. If the owner opts for NgRx SignalStore instead (`@ngrx/signals` 22.0.1 supports Angular 22, MIT), use it for those four stores and nothing else, and decide before F1 starts so the pattern is uniform.

Owner decided after E8 (2026-12-18): **NgRx SignalStore** (`@ngrx/signals` 22.0.1, exact) for the shared stores **and for each page's state**, because a fixed store shape keeps features written by an AI uniform. Shared stores live in `src/app/store/`; a page store sits next to its page and is provided by it. Reference steps first, as in phase 0: F0a (shared store) and F1's first commit (page store) are reviewed carefully, then their approved shapes go into a guide in the skills, which every later store follows.

| Step | Work | Commit |
|---|---|---|
| F0a | Reference step for shared stores. Add `@ngrx/signals` 22.0.1 (exact; peers `@angular/core ^22`, `rxjs ^7.4`, MIT). Read the API in the installed version (typings, docs) rather than from memory. The session service becomes `SessionStore` (`signalStore` with `withState` from `localStorage`, `withComputed`, `withMethods` with `patchState`, `withHooks` for the other-tab listener; the raw restaurant id private with a leading `_`), same public signals and methods; its unit tests pass with only the name changed | `refactor: keep the session in a signal store` |
| F0b | The basket and the notifications as signal stores, the same way | `refactor: keep the basket and notifications in signal stores` |
| F1 (first commit) | Owner, after F0: reference step for page stores, the worker news page. Its state in a store the page provides (`withState`: applied filters, sort, page, loaded list, removal message; `withComputed`: the list request; the list loaded by an `rxMethod` with `switchMap` fed by that request, so it keeps the old list while loading and cancels older requests; actions as methods). The component keeps input drafts not yet applied (until phase G), view toggles and DOM state. `OnPush` on the news page and form follows in the next commit, once the news form is converted (an `OnPush` parent stops checking the form's plain fields). Then a guide with both reference shapes | `refactor(news): keep the worker news page in a signal store` |
| F1 | Convert component state to signals and data loading to `toSignal`, `rxResource`/`httpResource` or subscriptions with `takeUntilDestroyed`, feature by feature. Remove each `setTimeout` and `detectChanges` workaround by fixing its cause. Set `ChangeDetectionStrategy.OnPush` on each finished component. Worker pages that depend on the chosen restaurant derive their data from the session's `chosenRestaurant` signal (in the `rxResource`/`resource` params), so changing the restaurant refetches by itself; in the last worker commit remove the shell's stop-gap that re-creates its router outlet on a change (`*ngFor` over `[outletKey]` in `main-nav`); the test "loads the open page again for the restaurant an admin chooses" must keep passing unchanged. Order: public pages (menu, news, contact, order, reservation), then worker pages (login, main-nav, dashboard, employees, employee-info, news, menu, orders, supply, restaurant, invoices, statistics). One commit per feature folder (owner, F1, after the order page: from the rest of the public pages on, a feature's store and its OnPush go into one commit with one visual check, and small features are grouped: 1 the rest of the public pages (reservation, main page, restaurant choice, 404 page); 2 login, main nav, dashboard; 3 employees list and employee info with job, personal data and schedule; 4 menu management; 5 orders; 6 reservations, supply, restaurant; 7 invoices; 8 statistics, the outlet stop-gap's removal and the app shell (the root: on push before the worker pages, it would stop checking every page still marked `Eager`); mutation check, visual check and test runs per step as before) | `refactor(orders): move state to signals and onpush` etc. |
| F2 | Third-party check under `provideZonelessChangeDetection()` in a throwaway run: ng-bootstrap modals, datepicker and timepicker; ngx-charts including the `ResizeObserver` code in `statistic.component.ts` (drop `NgZone.run`, write to a signal); FullCalendar event callbacks. Fix what breaks | `refactor: make third-party integrations zoneless-safe` |
| F3 | Remove `provideZoneChangeDetection()`, remove `zone.js` from `angular.json` polyfills and from `package.json`. Make tests zoneless too | `feat: run the application zoneless` |
| F4 | Owner, after B7: clear the lint warnings no earlier step removed, one rule per commit (on 2026-12-16 about 1250: explicit member accessibility 750, return types 216, `id-length` 89, member ordering 24, and what phases D–F leave of the others), so J1 only raises severities | `refactor: add explicit member accessibility` etc. |

### Phase G: signal forms

Signal Forms are stable from Angular 22 (`@angular/forms/signals`). Docs: `https://angular.dev/guide/forms/signals/overview`, plus the `comparison` and `migration` pages. Read them before G1; do not write the API from memory.

| Step | Work | Commit |
|---|---|---|
| G1 | Spike, reported but not necessarily committed: bind `[formField]` to `ngbDatepicker`, `ngbTimepicker` and a plain `<select>`. These ng-bootstrap widgets are `ControlValueAccessor` based, and the three adapters in `app/adapter` sit on top. **Verify** whether that works directly. If not, choose between a thin wrapper component implementing the signal-forms custom-control contract, or `compatForm` from `@angular/forms/signals/compat`. Agree the choice with the owner | none, or `refactor: add signal form date and time controls` |
| G2 | Rewrite the two custom validators as signal-forms validation rules and add shared schema helpers for repeated rules (required 87×, pattern 47×, phone, email). Decide how backend validation errors (today `errors: Map<string, string>`) are mapped onto fields | `refactor: add signal form validators and schemas` |
| G3 | Pilot: `login-page`. Define the model interface, `signal` model, `form()` with schema, `[formField]` bindings, submit handling, tests. This is the reference pattern for the rest; get it reviewed carefully | `refactor(login): migrate to signal forms` |
| G4–G10 | Owner, after G3: small forms grouped, one commit per step, simplest first; each form in a step still gets its own tests, behaviour changes and mutation check in the report, one visual check per step. G4 `contact` and `customer-reservation`; G5 `order-form`; G5b the order info page (`order-info`: its online and restaurant order forms with their `order-customer` and `order-dishes` children, which bind to the page's form groups and so move with them; owner, G5); G6 `news-form` and `supply-page`; G7 `restaurant`; G8 `menu-page` (meal form with its ingredients); G9 `employee-info` (job, personal data, schedule); G10 `invoice-form` (party and goods). `reservations` has only filter inputs (`ngModel`), so it moves to G14. A step that goes clearly over the commit size gets a split proposed | `refactor(contact): migrate to signal forms` etc. |
| G14 | Convert the `ngModel` filter inputs (about 90 bindings in list pages) to signal forms or plain signals with two-way binding, one commit per page if the diff is large | `refactor: migrate filter inputs off ngmodel` |
| G15 | Remove `ReactiveFormsModule`, `FormsModule` and every `Untyped*` import. Grep must return nothing for `FormBuilder`, `FormGroup`, `formControlName`, `ngModel`. Owner, G1: `FormsModule` stays where a select keeps `[ngValue]` options, since `NgSelectOption` comes only from a module | `refactor: remove reactive and template-driven forms` |

### Phase H: design system, typography and rem units

Runs after the forms phase, when templates are split and stable, and before text extraction. Section 10 holds the inventory and the rules.

The app already has a design system underneath it: Bootstrap 5. The work is to configure Bootstrap properly and remove everything that bypasses it, not to build a second system next to it. Unit and flow tests do not see visual changes, so every step in this phase is either provably value-preserving or comes with before/after screenshots for the owner (same pages, desktop and mobile width).

| Step | Work | Commit |
|---|---|---|
| H1 | Restructure styles without changing output: `src/styles/` with `_tokens.scss` (Bootstrap variable overrides and CSS custom properties), `_typography.scss`, `_components.scss`, and `styles.scss` importing them. Move the existing `$grey` theme extension there. Deal with Sass deprecations (`~` imports, `@import`): Bootstrap 5.3 itself still uses `@import`, so silence those warnings for the dependency only | `refactor(styles): organise global styles into tokens, typography and components` |
| H2 | Self-host the three fonts with `@fontsource/*` packages instead of three render-blocking `@import url(fonts.googleapis.com…)` calls (one is duplicated in `news.component.scss`). Licences: Lato and Kaushan Script OFL-1.1, Permanent Marker Apache-2.0. Define `--font-item-title` (Lato: dish names and news titles, not the body text), `--font-display`, `--font-accent` | `perf(styles): self-host web fonts` |
| H3 | Add `stylelint` 18 with `stylelint-config-standard-scss`: disallow `px` (allow-list: border widths, `box-shadow` offsets, media queries), disallow raw hex/rgb colours and raw `font-family` outside `_tokens.scss`, disallow `!important`, disallow tag selectors in the global styles except `html` and `body` (`selector-max-type: 0`, section 10 rule 8). Add `@angular-eslint/template/no-inline-styles` (bindings like `[style.height]` allowed where a value is truly dynamic). Both start as `warn`. Add `lint:styles` to `check` and to the pre-commit hook | `build: add stylelint and forbid inline styles` |
| H3b | Clear the warnings of the standard stylelint config that no later step covers (55 at H3): delete the 24 empty component stylesheets and their `styleUrl`; then `stylelint --fix` and hand fixes for number precision (`16.66666667%`), media-feature range notation (`max-width: 1200px` → `width <= 1200px`), `::before`, colour notation (`#333`, `rgb`, alpha in `%`) and the `$`-variable empty line. Vendor prefixes one by one: drop those the supported browsers no longer need, keep those still needed (`-webkit-background-clip: text`). The `background-size` overridden by the `background` shorthand in `.removeBtn`/`.editBtn` is left to H8, which replaces them. CSS diff for every change; screenshots where the compiled output changes | `refactor(styles): remove empty component stylesheets`, `style(styles): apply the standard stylelint notation` |
| H4 | Exact unit conversion, no visual change: every `px` in SCSS becomes the same size in `rem` at a 16px root (`10px` → `0.625rem`). 44 occurrences in 7 files. Tool-assisted; keep `1px` borders and media-query breakpoints as they are | `refactor(styles): convert px to rem` |
| H5 | Define the tokens from what the app uses today, then present them to the owner before applying: a type scale (current sizes: 13, 16, 18, 20, 24, 26, 36, 40, 60px and 1.5rem, to be reduced to about seven steps), font weights, a colour palette (11 distinct colours today, several of them near-identical greys), radii (`10px` is used 31 times), shadows, and Bootstrap's spacing scale for all spacing. Map them onto Bootstrap variables where one exists (`$font-size-base`, `$headings-*`, `$border-radius`, `$theme-colors`) so Bootstrap components pick them up | `feat(styles): define design tokens and type scale` |
| H6 | Remove the 177 inline `style="…"` attributes, feature by feature. Use a Bootstrap utility when one matches (`rounded`, `fs-*`, `fw-*`, `align-middle`, `clearfix`), otherwise a named class in `_components.scss` or the component stylesheet built from tokens. `style="cursor: pointer"` on a non-button (28 times) usually marks a clickable `div`/`span`: turn it into a real `<button>` or link, which also fixes keyboard access. Sizes snap to the type scale here, so this changes visuals slightly: screenshots required. One commit per feature folder | `refactor(dashboard): replace inline styles with tokens and utilities` etc. |
| H7 | Typography roles as classes or heading styles (`.display-title` for the Permanent Marker hero, `.script-title` for Kaushan Script headings, body, caption), responsive sizes with `clamp()` instead of duplicated media queries, a sensible heading hierarchy per page (one `h1`) | `feat(styles): apply typography roles` |
| H8 | Icons: `styles.scss` embeds four SVGs as data URLs (`.removeBtn`, `.editBtn`, `.calendar`, sort arrow) whose comments say "Font Awesome Pro … Commercial License". Replace them with `<fa-icon>` from the free packages already installed, and delete the embedded copies | `refactor(styles): use font awesome components for icons` |
| H9 | Extract the small set of UI pieces that are repeated across pages into shared presentational components, only where duplication already exists: form field with label and error message, page/section header, sortable table header, confirm dialog, loading and empty states. Add a dev-only `/styleguide` route that shows tokens, type scale and these components | `feat(ui): add shared ui components and a style guide page` |
| H10 | Raise the stylelint and inline-style rules to `error` | `build: enforce style rules` |

### Phase I: internationalisation

Runs after the forms phase, when templates are in their final shape and already split into small components. Section 8 explains the choice of library.

The existing tests find elements by Polish text. Keep them unchanged: `render-app.ts` loads the Polish translation file, so a test that still passes proves the extracted text is identical.

| Step | Work | Commit |
|---|---|---|
| I1 | Separate display text from data. Enums such as `PeriodType`, `OrderType`, `ChartType` use Polish labels as their values (`DAY = 'Dzień'`; the unused `Workstation` enum was removed at B5). First find out whether those values are sent to or received from the backend (**verify** against `../restaurantservice`). Give enums stable values and move the labels to a lookup. If the backend expects the Polish strings, stop and report: that needs a backend change | `refactor: separate enum values from display labels` |
| I2 | Add `@ngx-translate/core` and `@ngx-translate/http-loader` (18.1, peers Angular 18+; read the current docs for the provider API and for zoneless/`OnPush` behaviour of the `translate` pipe, **verify**). Add `public/i18n/pl.json`, a `LanguageService` (signal with the current language, persisted, default from the browser), and an interceptor that sends `Accept-Language`. Key convention: `feature.component.element`, nested JSON, no sentence fragments glued together in code | `feat(i18n): add ngx-translate with polish as the base language` |
| I3 | Extract texts feature by feature, one commit per feature folder: element text, `placeholder`, `title`, `alt`, `aria-label`, validation messages, text built in TypeScript. About 470 strings in 38 templates. Use interpolation parameters and plural rules rather than string concatenation | `refactor(i18n): extract order page texts` etc. |
| I3b | Owner, E5b2: evaluate moving dates to the JavaScript `Temporal` API (`PlainDate` for calendar days, `PlainDateTime` for restaurant wall-clock times, `Instant`/`ZonedDateTime` in Europe/Warsaw for server-stamped moments) instead of `Date`; date-fns was considered and not chosen, as it keeps everything in `Date`. First check which browsers ship `Temporal` natively and measure the polyfill (`temporal-polyfill`, which FullCalendar 7 uses) in the build, then let the owner decide; the fallback is plain `{year, month, day}` helpers. Done before I4 so date displays are reworked once | `refactor: represent dates with Temporal` |
| I4 | Make formatting follow the selected language. `LOCALE_ID` is fixed at bootstrap, so the 40 uses of `date`/`currency`/`number` pipes do not react to a runtime switch: replace them with thin pipes that read `LanguageService` and use `Intl`. Replace `DayPipe` and `MonthPipe` (hard-coded Polish names) with `Intl.DateTimeFormat`. Provide a custom `NgbDatepickerI18n`, switch the FullCalendar `locale` option reactively, check ngx-charts axis formatting | `feat(i18n): format dates and numbers for the selected language` |
| I5 | Loosen Poland-only validation where it blocks foreign users: the name, surname, street and city patterns in `regex-pattern.ts` only accept Polish letters; use Unicode letter classes (`\p{L}` with the `u`/`v` flag). Phone, postal code and PESEL rules are business decisions: list them for the owner instead of changing them | `fix: accept international characters in name and address fields` |
| I6 | Add English (`en.json`) and a language switcher in the public header and the worker navigation. Add a test that fails when a key exists in one language file and not in another, and tests for switching language | `feat(i18n): add english and a language switcher` |

Out of scope for the frontend, to be listed for the owner: validation messages returned by the backend and shown as-is (`errors.get('name')`), and content stored in the database (dish names, news, restaurant descriptions).

### Phase J: close out

| Step | Work | Commit |
|---|---|---|
| J1 | Raise every remaining `warn` rule to `error` and fix the leftovers. Enable `@angular-eslint/prefer-on-push-component-change-detection` with `allowExplicitOnPush: false` (owner, F1: OnPush is the default, so neither `Eager` nor a redundant `OnPush` stays), `prefer-standalone`, `template/prefer-control-flow`, `prefer-signals` | `build: enforce strict lint rules` |
| J2 | Dependency audit: `pnpm audit` and `pnpm outdated`; fix or document every finding. Run a licence check over the full dependency tree (`license-checker` or `pnpm licenses list`) and report anything that is not MIT, Apache-2.0, BSD, ISC, 0BSD, OFL or CC-BY | `build: resolve audit findings` |
| J3 | Optional, owner decides each: the basket's delivery fee and minimum order from the backend once it provides them (owner, F0b: they live in `BasketStore`'s `withProps` until then; this also ends the hard-coded 5 zł fee that ignores the restaurant's own fee); multi-stage `Dockerfile` that builds the app; move to Node 24 LTS; a few Playwright visual snapshots of the style guide page; the security improvements in section 13; the supply page's row errors keyed by field name and row id glued into one string (`'quantity' + id`), which the template rebuilds: a `computed` with each row's own errors instead (owner, 2026-12-23: a design cleanup, not a performance issue; the other `Map` lookups in templates stay, as decided at F1); the self-hosted fonts' licences shipped with the font files (found in J2: `3rdpartylicenses.txt` covers JavaScript only, so OFL 1.1 for Kaushan Script and Lato and Apache-2.0 for Permanent Marker are missing; copy the three licence files into the served assets) | separate `build:` commits |
| J4 | Update the README (scripts, Node version, architecture notes, and the follow-up work of section 14 with the backend notes of section 13, so they outlive this plan). Delete this plan and the progress file, and remove the "Migration in progress" section from `CLAUDE.md`. Merge to `master` with a merge commit, not a squash: the step-sized commits are the reviewed history | `docs: update readme after migration` |

## 6. ESLint and formatting rules requested by the owner

Compared with the owner's reference project at B1 and decided there (owner, 2026-12-16): the plan's rules and the reference project's are combined. Every rule that cannot be fixed automatically starts as `warn` (raised to `error` in J1, or earlier where a step says so).

| Requirement | Rule | Notes |
|---|---|---|
| Import ordering | oxfmt `sortImports` | Verified at B1: oxfmt 0.82 has it. Groups: builtin, Angular (custom group `@angular/**`), third party, app (`src/…` through `internalPattern`), relative. Side-effect imports are not moved. Names inside `{ }` are not sorted. No `simple-import-sort` |
| Blank lines around statements | `@stylistic/padding-line-between-statements` | Blank line before `if`, `for`, `while`, `switch`, `try`, `return` and before `const`/`let`/`var` after another kind of statement; after `if`, `for`, `while`, `switch`, `try` and after a block of declarations; any between consecutive declarations |
| Max nesting depth 3 | `max-depth: ['error', 3]` | Starts as `warn` |
| Max 400 real lines per file | `max-lines: ['error', { max: 400, skipBlankLines: true, skipComments: true }]` on `*.ts` and `*.html` | Verified at B1: the rule fires on templates under the Angular template parser, so no extra script. Spec files are exempt |
| Always use braces | `curly: ['error', 'all']` | Auto-fixable |
| No unused imports | `unused-imports/no-unused-imports` (auto-fix) and `unused-imports/no-unused-vars` (`args: 'all'`, a leading `_` marks a value unused on purpose) | Turn off `@typescript-eslint/no-unused-vars` to avoid double reports |
| Formatting | oxfmt only: single quotes, tabs of width 4, line width 120; JSON and YAML with 2 spaces; Markdown not formatted (its tables would be realigned). `.editorconfig` matches | Do not enable ESLint rules that fight the formatter (quotes, indent, semicolons, line length) |
| No type-checker workarounds (owner, step 0.7) | `@typescript-eslint/no-unsafe-type-assertion`, plus from the reference project: `consistent-type-assertions` with `assertionStyle: 'never'` (`as const` allowed), `no-non-null-assertion`, and `no-restricted-syntax` against definite-assignment declarations (`field!: T`) | Verified at B1: the rule exists in typescript-eslint 8.72+. Model the data instead: nullable fields, separate types for form drafts and for what the backend sends (as the `*Reply` test builder types do). Also covers spec and test builder code |
| From the reference project | `id-length` (min 3; `i`, `j`, `x`, `y`, `dx`, `dy`, `_` allowed), `@typescript-eslint/max-params` (3), `member-ordering` (fields, constructor, public, protected, private methods), `no-unsafe-argument`/`-assignment`/`-call`/`-member-access`/`-return`, `explicit-function-return-type`, `no-deprecated` (also catches the deprecated `subscribe(next, error)`, so no rxjs plugin), `@angular-eslint/prefer-inject`, `app` prefix for component and directive selectors, presets `@eslint/js` recommended, `typescript-eslint` recommended and stylistic, `angular-eslint` `tsRecommended`, `templateRecommended`, `templateAccessibility`, `processInlineTemplates`; templates: `prefer-self-closing-tags`, `no-call-expression` (allow-list of signals; removed at F1 by the owner: it cannot tell a signal read from a method call, so it only made noise) | `max-params` fires on constructor injection until D4a. Not adopted: `template/i18n` with custom IDs, which belongs to `@angular/localize` (section 8 chose ngx-translate) |

Also enabled: `eqeqeq`, `prefer-const`, `no-console` (no exceptions since E6d: the app writes nothing to the console), `@typescript-eslint/no-explicit-any` (`error` from E5), `@typescript-eslint/no-floating-promises`, `max-lines-per-function` at 50 and `complexity` at 10 (spec files exempt from both). `@typescript-eslint/explicit-member-accessibility` with `explicit`, as in the reference project, constructors excepted (owner, B3); its fix only removes keywords, so it is a `warn` rule, not one B4 fixes. New and rewritten code takes dependencies with `inject()`, never through constructor parameters (owner, B3; `prefer-inject` reports the rest until D4a).

Set up at B3: rules whose automatic fix removes every report they make are `error`, all others `warn`, including the presets' (`no-empty-function`, `no-empty-lifecycle-method`, `prefer-for-of`, `click-events-have-key-events`, `interactive-supports-focus`, `label-has-associated-control`). Off until their own steps, because their fixes or reports belong there: `prefer-standalone` (its fix removes `standalone: false`, which breaks `AppModule`; D1), `prefer-on-push-component-change-detection` (its fix switches components to OnPush; F1), `template/prefer-control-flow` (D3); J1 enables all three. Typed linting reads `tsconfig.app.json` and `tsconfig.spec.json`: TypeScript 6 loads no `@types` by default, so the root `tsconfig.json` has no Jasmine types and the project service, which uses it, saw every spec call as `any`. Files in neither project (`environment.prod.ts`, reached only through `fileReplacements`, and two models nothing imports) are linted without type information; B5 removes the dead ones from that list.

## 7. Known risks

| Risk | Where | Mitigation |
|---|---|---|
| Tests written on Angular 13 have to survive nine majors, the standalone migration and a runner change | Phases A, C, D | User-level queries only, HTTP faked at the transport layer, all setup in one helper |
| Tests cannot cover the real backend contract | Everything | The owner still smoke-tests against the running backend, at least after A13, D1, E4, F3, G15 and every visual step of phase H |
| pnpm's strict `node_modules` exposes undeclared imports | A6 | Declare the missing packages in that step |
| ng-bootstrap date and time pickers with signal forms | G1 | Spike first; fall back to wrapper controls or `compatForm` |
| ngx-charts still depends on deprecated `@angular/animations` | A12, F2 | Keep the package; watch for a ngx-charts release that drops it |
| Router navigation instead of page reload exposes stale in-memory state | E4 | Session service owns the state and clears it explicitly |
| `oxfmt` is pre-1.0 | B1 | Pin the exact version; upgrade deliberately in its own `style:` commit |
| Build output path changes with the application builder | A10 | Update `Dockerfile` in the same step |

## 8. Internationalisation: built-in `@angular/localize` or ngx-translate

Decision: **ngx-translate**, a runtime translation library. The owner can overrule this; the facts below are what it rests on.

| Criterion | Built-in i18n (`@angular/localize`) | ngx-translate | What it means for this app |
|---|---|---|---|
| When translation happens | At build time, one bundle per language | At run time, from JSON files | |
| Switching language | Navigates to another build (`/en/…`), full page reload | Instant, no reload | The basket lives only in memory (`BasketService`), so a reload in the middle of an order empties it |
| Adding a language | New XLF file, rebuild, redeploy, new nginx location | Add one JSON file | The stated goal is to open the app to many more languages |
| Deployment | One folder and one nginx rule per language; build time grows with every language | Unchanged: one build, the current single nginx `try_files` rule | Today there is one Docker image with one SPA fallback |
| Dates, numbers, currency | Correct automatically; `LOCALE_ID` is fixed per build | Extra work: `LOCALE_ID` does not change at run time (step I4) | 40 pipe uses, ng-bootstrap datepicker, FullCalendar |
| Missing or misspelled keys | Caught at build time | Silent at run time unless tested (step I6 adds the test) | |
| Runtime cost | None | Small: one JSON request and pipe evaluation | Not significant at this size |
| SEO, per-language URLs | Strong, especially with SSR | Weak | The app is a client-rendered SPA with no SSR, so the built-in advantage is mostly unused |
| Maintenance | Part of Angular | 18.1.0 released 2026-10-27, MIT, peers Angular 18+ | Both are current |

The built-in system would be the better choice if the app later gets server-side rendering and needs a separate indexable URL per language, or if translations are handled by an agency working with XLIFF files. Transloco (`@jsverse/transloco` 8.4) is a comparable runtime library with a ready-made locale-formatting add-on; it was not requested and its last release is older (2026-06), so it is only a fallback if ngx-translate turns out to have a problem with zoneless change detection.

## 9. Test quality

A test is worth keeping only if it fails when the behaviour it names is broken. Every rule below serves that.

### What each test must be

1. **About one behaviour a user or caller can observe.** The name states it as a sentence, in English: `shows the required-password message when the form is submitted without a password`. UI text belongs in the assertions, not in the name (except table-driven unit tests, whose names show input and output). Names like `should create`, `should work` or `onSubmit` are not accepted.
2. **Driven through the public surface.** Flow tests type, click and read the screen. They never call component methods, read component fields, or query by CSS class or element id. Unit tests call the exported function or the public method.
3. **Asserting the outcome, precisely.** What the user sees, what request was sent (method, URL, full body, relevant headers), where the app navigated, what was stored. Compare whole values with `toEqual`; do not settle for `toBeTruthy`, `toBeDefined` or "was called".
4. **Arranged from readable data.** Use builder functions in `src/testing/builders` with sensible defaults (`anEmployee({ role: 'MANAGER' })`), so each test shows only the values that matter to it. No copy-pasted object literals of 30 lines.
5. **Structured as arrange, act, assert**, separated by blank lines, with no `if`, loops or `try/catch` in the test body. Table-driven cases (`[input, expected]` rows) are fine for validators and pipes.
6. **Independent.** No shared mutable state, no dependence on test order; `localStorage` and HTTP expectations are reset in the helper, and `HttpTestingController.verify()` runs after every test so an unexpected or missing request fails the test.
7. **Deterministic.** No real timers, no `setTimeout` waits, no real dates: inject or fake the clock, and wait with `findBy…`/`waitFor`.

### What is rejected in review

- A test with no assertion, or whose only assertion is that the component exists.
- Asserting on a value the test itself supplied through a mock (it proves the mock works).
- Mocking the unit under test, or mocking so much that no production code runs.
- Snapshot tests of whole templates.
- A test that covers three behaviours and so cannot say which one broke.
- Negative assertions that pass vacuously: `queryByText('…')` being absent must be paired with a positive check that the screen has actually rendered.
- Edge cases skipped for logic: validators, pipes and utilities need boundaries (empty, minimum, maximum, one past the maximum, malformed input), not one happy-path value. For the PESEL validator that means valid numbers, a wrong check digit, wrong length, non-digits, and empty.

### Proving a test can fail

Coverage numbers do not show this, so each test step includes a manual mutation check (how often and how exactly: the `writing-tests` skill, `references/mutation-check.md`; the full check for test commits, with no mutation for `// BUG?` tests whose fix is already decided; for fixes that turn `// BUG?` tests around, one run of the new tests against the old code instead; one manual check for small fixes; no batching of mutations):

1. For every test, make the smallest production change that breaks the behaviour in its name (remove the validator, change the URL, drop a field from the request body, invert a condition).
2. Run the suite and confirm that this test fails, with a message that points at the problem.
3. Revert the change.
4. Put a table in the step report: test name, mutation made, failed as expected (yes/no). A test that survives its mutation is rewritten before the step is reported. `git status` must show no production change left behind.

Optional, after the Vitest switch (phase C): run a mutation-testing tool such as Stryker over `validators`, `pipe`, `utility` and the services with logic, as an automated version of this check (**verify** Vitest and Angular 22 support first).

### Shape of a flow test

Illustrative only: written against the current login template, for Angular 13 with Testing Library 11 and Jasmine. `renderApp` and `aLoginResponse` are the helpers this plan asks for; make it compile and pass, then treat the approved version as the reference.

```ts
describe('Login page', () => {
  it('logs the employee in and stores the session when the credentials are accepted', async () => {
    const user = userEvent.setup();
    const { http, navigation } = await renderApp(LoginPageComponent);

    await user.type(screen.getByPlaceholderText('Nazwa użytkownika'), 'jkowalski');
    await user.type(screen.getByPlaceholderText('Hasło'), 'secret');
    await user.click(screen.getByRole('button', { name: 'Zaloguj się' }));

    const request = http.expectOne({ method: 'POST', url: 'http://localhost:9000/employee/login' });
    expect(request.request.body).toEqual({ username: 'jkowalski', password: 'secret' });
    request.flush(aLoginResponse({ accessToken: 'token-1', role: 'MANAGER' }));

    expect(localStorage.getItem('accessToken')).toBe('token-1');
    expect(localStorage.getItem('role')).toBe('MANAGER');
    expect(navigation.assign).toHaveBeenCalledWith('/admin');
  });

  it('shows the required-password message and sends nothing when the password is empty', async () => {
    const user = userEvent.setup();
    const { http } = await renderApp(LoginPageComponent);

    await user.type(screen.getByPlaceholderText('Nazwa użytkownika'), 'jkowalski');
    await user.click(screen.getByRole('button', { name: 'Zaloguj się' }));

    expect(screen.getByText('Hasło jest wymagane')).toBeTruthy();
    http.expectNone('http://localhost:9000/employee/login');
  });
});
```

What makes these acceptable: the name is the behaviour; the user's actions are the only input; the request body is compared in full; the second test proves both the message and that nothing was sent. The login inputs have no labels, only placeholders, which is why `getByPlaceholderText` is used; adding proper labels is a separate `fix(a11y):` commit, after which the queries switch to `getByLabelText`.

### Review checklist for the owner

For each spec file: does every test name describe behaviour; would I notice from the failure message what broke; is anything asserted that the test itself set up; does the mutation table cover every test; are the boundaries of validators and formatters covered; could the test survive the component being rewritten with signals and signal forms without edits? If the last answer is no, the test is tied to implementation and should be reworked.

## 10. Styling inventory and rules

### What exists today

| Area | Finding |
|---|---|
| Foundation | Bootstrap 5 Sass, with one custom theme colour (`grey: #333333`) added through the theme maps |
| Stylesheets | 39 SCSS files, 284 lines in total, 22 of them empty. Most styling is not in stylesheets |
| Inline styles | 177 `style="…"` attributes in templates, carrying 110 of the `px` values. Most repeated: `border-radius: 10px` (31), `cursor: pointer` (28), `font-size: 18px` (16), `font-size: 20px` (9), `clear: both` (9). Worst files: `dashboard` (31), `main-nav` (18), `menu-page` (15) |
| Units | 44 `px` in SCSS, 5 `rem`. Font sizes are ad hoc: 13, 16, 18, 20, 24, 26, 36, 40, 60px, 1.5rem, 2rem |
| Fonts | Permanent Marker, Kaushan Script and Lato loaded from Google Fonts with `@import url()`; `font-family` set inline in templates |
| Colours | 11 distinct literal colours, no variables besides `--grey` |
| Other | 5 `!important`, 3 copies of the same 1200px media query, layout heights computed in TypeScript (covered by step E7) |

### Rules from phase H onwards

1. Sizes are in `rem` (or `em` for things that should scale with their own text, `%`/`fr`/viewport units for layout). `px` only for hairline borders, shadow offsets and media-query breakpoints.
2. No literal colours, font families, font sizes, radii or shadows outside `_tokens.scss`. Components use tokens (`var(--…)` or Bootstrap variables).
3. No `style="…"` attributes. Use a Bootstrap utility first, a component class second. Style bindings are for values computed at run time.
4. Spacing comes from Bootstrap's scale (`m-*`, `p-*`, `gap-*`, or `map-get($spacers, n)` in SCSS). No one-off margins.
5. Clickable things are `<button>` or `<a>`, never a styled `div`.
6. Customise Bootstrap through its Sass variables before writing override CSS. No `!important`, no `::ng-deep`.
7. Shared UI components are presentational: inputs and outputs only, no services, `OnPush`.
8. Global styles target classes. Tag selectors only for `html` and `body` (the page itself); the look Bootstrap gives a tag (links, headings, tables) is changed through its Sass variables. Component stylesheets are scoped to their component and are not bound by this rule.
9. Layout with flex or grid (Bootstrap's `d-flex`, `justify-content-*`, `row`/`col`, or `display: flex`/`grid` in a stylesheet), never `float` or `clear`: stylelint rejects them in stylesheets (`property-disallowed-list`, added during H6, an error since H10); Bootstrap's `float-*` and `clearfix` classes in templates are left to review, as no linter sees them.

## 11. Decisions the owner still has to make

Ask at the step where each one is needed; do not guess.

| Decision | Needed at | Default if the owner has no preference |
|---|---|---|
| Add form labels where inputs only have placeholders | 0.5 | Decided at 0.5: no labels; tests use `getByPlaceholderText` |
| pnpm from the start (pnpm 8 on Node 16) or at A6 | 0.1 | At A6 |
| `explicit-member-accessibility` lint rule | B3 | Decided at B3: `explicit`, constructors excepted |
| Gateway address for the nginx `/api` rule | E1 | Environment variable in the container, `http://localhost:9000` for local use |
| How errors are shown to the user (toast or inline) | E6 | Inline for form errors, toast for failed loads |
| Plain signal services or NgRx SignalStore | before F1 | Decided after E8: NgRx SignalStore for shared stores and page state |
| Date/time picker approach for signal forms | G1 | Whatever the spike shows works without a compatibility layer |
| Type scale, colour palette and radii | H5 | Proposed by the implementer from current usage |
| Dates as `Temporal` or as plain `{year, month, day}` helpers | I3b (evaluated 2026-12-23, see the progress file) | Decided (owner, 2026-12-23): `Temporal`, after the backend migration is merged, as its own frontend phase (section 14) |
| Phone, postal code and PESEL rules for foreign users | I5 | Unchanged |
| Second language | I6 | Decided at I6 (unattended, the default): English, formatted as en-GB |
| FullCalendar 7, multi-stage Dockerfile, Node 24 | J3 | Skip |

## 12. What this plan does not cover

- The backend: translated validation messages and content, the hard-coded `localhost:4200` redirects in the order service, token refresh (the refresh token is stored but only used at logout, so an expired access token logs the user out).
- Where tokens are stored. They stay in `localStorage`, as today; moving to cookies would need backend work.
- Automated end-to-end tests against the real backend, and automated visual regression. Both stay manual, done by the owner.
- Server-side rendering, PWA features and performance work beyond lazy loading and self-hosted fonts.

## 13. Security improvements to consider at the end of the migration

Collected during phase 0 (step 0.6, news flow). The owner decides each in step J3. None of them is needed for the migration itself.

| Area | Finding | Proposal |
|---|---|---|
| Payment redirect | The order form sends the customer to whatever address the backend returns for PayPal or PayU (`PageNavigation.assign(link)`). A compromised or misconfigured backend, or a tampered connection, could send customers to a fake payment page | Done in J3: only HTTPS pages of `paypal.com`, `payu.com` and their subdomains, without credentials in the address; otherwise the payment error message |
| Content-Security-Policy | nginx serves the app without a CSP | Done in J3 (see the progress file). Proposal was: add a CSP header in the nginx configuration: scripts, styles and images only from the app's own origin and the API (plus what fonts and payment pages need). Defence in depth against injected markup, tracking images and external media |
| Session token | The access and refresh tokens live in `localStorage`, so any script injection anywhere would steal an employee's session. Phase E centralises the session but keeps the storage | Waits for the backend (owner, J3): keeping the access token in memory only would log employees out on every reload, since the app never refreshes tokens. Then: move to `httpOnly`, `Secure`, `SameSite` cookies (needs the backend), or at least keep the access token in memory only |
| Transport | The API base URL is `http://localhost:9000` | The app calls `/api` on its own origin since E1, so HTTPS is the server's TLS: deployment (owner, J3), nothing left in the code |
| HTML from data | Resolved in `fix(news): show news content as plain text with its line breaks`: the news detail rendered staff-typed content through `[innerHTML]`, which Angular's sanitizer only strips of scripts, event handlers and `style`; links (`href`, `target`, `download`), images, audio and video, and `class` (fake dialogs built from the app's own Bootstrap classes) stayed possible for anyone able to publish news | Keep the rule: no `innerHTML`, `outerHTML` or `bypassSecurityTrust…` in the app; if rich news content is wanted later, build a fixed set of formatting (or links recognised automatically) instead of rendering HTML |

Backend notes, outside the scope of this migration (`../restaurantservice` is read-only here):

- Image URLs: the menu and news services return absolute image links with the gateway address hard-coded (`IMAGE_URL = "http://localhost:9000/menu/image/"`, `…/news/image/`), which the browser loads directly, not through the frontend's `/api` proxy (E1). They work only where the browser can reach `localhost:9000`. Return a path (`/menu/image/{id}`, which the frontend prefixes with `/api`) or build the link from a configured public address.
- Uploaded images (news, menu) are checked by file extension only (`jpg`/`jpeg`), not by content; depending on how the files are served, a disguised file could be a problem on the backend's origin.
- The public news list (`GET /news/list/info?pageNr=`) returns pages of 5 without a total; the frontend ends the list on a page shorter than 5, so when the number of news is a multiple of 5 one more click returns an empty page first. Returning the total (or a `last` flag) would remove that click.
- Times: run every JVM explicitly in UTC (`TZ=UTC` or `-Duser.timezone=UTC`), stamp moments as `Instant`/`OffsetDateTime` sent with `Z`, keep restaurant wall-clock times (opening hours, reservations) zone-less (details in the progress file, `fix(ui): show restaurant times as the restaurant's wall-clock time`).
- Invoice VAT: the backend stores each good's `taxPrice` as sent; `TaxType` (A–E) has no rates, so only the frontend knows them (A 23 %, B 8 %, C 5 %, D and E 0 %). Put the rates on `TaxType` and check each good's VAT against `netPrice × rate` within a rounding tolerance, refusing or flagging a mismatch, instead of overwriting it: a supplier's printed VAT is the legal amount and may be rounded per line or per rate total.
- Invoice stock: adding an invoice adds its goods to the restaurant's stock, editing one does not (`updateSupply` is false), so a corrected quantity or a removed or added good leaves the stock as it was. Either apply the difference on edit or say in the API that edits do not touch the stock.
- Statistics, month period: `POST /order/statistic/` takes only the month number and applies it to the server's current year, so in January "Grudzień" means the coming December and no earlier year can be asked for. Accept a year with the month (`2026-12`).
- Statistics, enum parsing: the `@JsonCreator` of `PeriodType` and of `ChartName` returns an `OrderType` from the `OrderType` constants (copied from `OrderType`). Check against a running backend whether Jackson ignores it or fails, and give each enum its own creator.
- Statistics, restaurant: nothing checks that a manager asks only for their own restaurant's statistics (`placeId`); the frontend no longer offers another restaurant, but the API accepts any.
- Statistics, chart names: the request names a chart by its Polish title (`chartName`), so correcting a typo in a title ("Zrobek", "Ilość zamówień pod względem potraw w zamówienia") breaks the request; the frontend shows corrected labels and sends the old values. Send enum constants (`SOLD_DISH_INCOME`) instead of titles.
- Error keys (owner, E6c: mostly to be fixed on the backend side): the menu service's own handlers key ingredient errors as `ingredient[i].name`/`.unit`, while its validation handler gives `ingredients[i].amount`, so the frontend renames the singular. Other keys follow the request classes and differ from the frontend's field names (`phoneNr`, nested `address.city` …, `unitId`); the frontend renames them per form. Use one spelling for list keys, and agree field names with the frontend (or have phase G's form models mirror the request classes).
- Basket rules (owner, F0b): the delivery fee and the minimum order value come from configuration, not the frontend. The restaurant already has its own `deliveryFee` (edited on the worker restaurant page), yet the public basket charges a hard-coded 5 zł; the minimum order (30 zł, checked against the price with the fee) exists only in the frontend. Expose both through the API (for example with the restaurant's public details), the minimum from the backend's configuration.
- Reservations for all restaurants: `GET /restaurant/reservation/list` without `restaurant` returns every restaurant's reservations, but `ReservationShortInfo` has no restaurant, so a list of them cannot say where each is (and table numbers repeat across restaurants); the worker page therefore asks for nothing with "Wszystkie". Add the restaurant to the short info if an all-restaurants view is wanted.

## 14. Follow-up work after both migrations

Aligned with the backend migration on `migration/spring-boot-4` (its plan and progress file read on 2026-12-23, read-only). The backend already matches the frontend on trailing slashes (its step 0.7), order times sent with `Z` (G4; the frontend shows them right without a change), absolute image URLs with long caching (G2, G5) and a `429` with a message for repeated public writes (G3; the frontend shows the body's first message like any refusal). What follows needs work on the frontend once the backend side exists. Each item becomes its own step or phase, with the usual checks.

| Item | Waits for | Frontend work |
|---|---|---|
| Dates as `Temporal` (owner, 2026-12-23) | The backend merge: after G4 its API sends moments as `Instant` with `Z`, restaurant wall-clock times without a zone (`LocalDateTime`, accepted with or without the frontend's fake `Z`), calendar dates as `yyyy-MM-dd` and opening hours as `LocalTime` | `Temporal.Instant` (shown as `ZonedDateTime` in Europe/Warsaw), `PlainDateTime`, `PlainDate`, `PlainTime` instead of `Date`; the polyfill loaded only where the browser lacks it (I3b: 20 kB gzipped). Order: the datepicker and timepicker adapters and the models, then the stores, then the pipes (the only place that formats since I4). The fake-UTC `Z` on sent wall-clock times, `zonedTime`'s reading of zone-less strings as UTC and the order filter's day sent as UTC midnight go. Test against the real backend; timezone runs each step |
| Message keys | The backend's translation-key work (its messages are Polish sentences today, the gateway's `429` text included) | `{{ message \| translate }}` replaces `messageText`, and the pipe goes (I3) |
| Enum constant names | The backend sending `CASH`, `DAY`, `ONLINE`, `PIE_CHART`, … instead of Polish labels (`@JsonValue` on `PaymentMethod`, `PeriodType`, `OrderType`, `ChartName` today) | Remove `service/wire-names.ts` and the conversions in the order, statistics and menu services (I1) |
| Dictionary data in the user's language | The backend's dictionary phase (decided, not started): workstations, units and other reference data come back translated by `Accept-Language`, without frontend keys | The frontend sends `Accept-Language` since I2. The stores that load reference data once must load it again when the language changes, so a switch does not leave old-language names on screen |
| International names and addresses | The backend loosening its Polish-only `@Pattern`s for names, cities and streets (I5) | The patterns with `\p{L}` and the `u` flag in one `fix:` step; the street pattern's range and missing 0 with it (I5 line in the progress file) |
| Backend findings with an API change | Each item of section 13's backend notes and the backend plan's section 9 that changes an endpoint (statistics year, enum creators, manager's own restaurant, chart names as constants, error keys, basket rules from the API, …) | The matching service, store and tests, per item |
| FullCalendar 7 | The Temporal phase (v7 brings Temporal-based dates and needs `temporal-polyfill`), or an Angular 23 upgrade if FullCalendar 6's wrapper (Angular 12–22) does not support it | Not needed before (owner, J3): 6.1.22 is maintained (released 2026-10-16, after 7.0.0), supports Angular 22 and has no advisories; 7 brings features, not fixes. The upgrade restyles the calendar (no bundled CSS, a theme plugin, smaller text, new colours and spacing), rewrites the shift buttons (an `<ng-template #eventContent>` instead of HTML and reading `event.el`'s children, since the DOM and `fc-*` classes change), renames options (`customButtons` → `buttons`, the toolbar off by default, new locale shape) and moves imports to `@fullcalendar/angular/...` with `fullcalendar` as the peer |
| Login without the password grant | Backend and Keycloak (the backend's G3 notes that OAuth 2.1 removes the password grant) | Authorization Code with PKCE instead of the login form posting credentials; a larger change on both sides, for after both migrations |

Deployment, no code: the nginx `/api` rule points at the gateway; the backend's public image address (`PUBLIC_URL`) must be one the browser reaches, for example the frontend's `/api` prefix; the backend's CORS origin is configurable, though with nginx in front the app and the API share an origin.
