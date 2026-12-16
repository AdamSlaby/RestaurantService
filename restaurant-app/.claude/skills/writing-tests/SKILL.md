---
name: writing-tests
description: Conventions and tools for tests in the restaurant-app Angular frontend. Use whenever you write, change or review a *.spec.ts file, add helpers or builders under src/testing, run the test suite, or do the mutation check that proves a test can fail. Covers unit tests (validators, pipes, utilities, adapters, services with logic), flow tests through the UI with Angular Testing Library, renderApp and the fake backend, test structure and naming, test data builders, timezone-independent dates, "// BUG?" tests, the mutation check script and the report table.
---

# Writing tests in restaurant-app

A test is worth keeping only if it fails when the behaviour it names is broken.
Every rule here serves that. The owner reviews every test step; these are the
conventions they approved.

## When writing tests

1. Read the reference for the kind of test you are writing:
   - Unit tests for pure logic: [references/unit-tests.md](references/unit-tests.md)
   - Flow tests through the UI (pages, forms, guards, interceptors): [references/flow-tests.md](references/flow-tests.md)
   - A change that must keep the look (accessibility fixes that change element types or
     classes): prove it with screenshots, [references/visual-check.md](references/visual-check.md)
2. Copy the shape of the examples in that reference. They are the approved shape;
   existing specs may have drifted.
3. Write tests for today's behaviour. A suspected bug gets a `// BUG?` test, not a fix
   (see the unit test reference); the fix is a separate `fix:` commit.
4. Run the suite, including the timezone runs if anything touches dates, times or the framework.
5. Run the mutation check where the rules in
   [references/mutation-check.md](references/mutation-check.md) ask for it: the full
   check for test commits, except `// BUG?` tests whose fix is already decided; for fixes
   that turn `// BUG?` tests around, one run of the new tests against the old code; one
   manual check for small fixes.
6. Report: what was added, what the checks printed, the mutation table, and every
   `// BUG?` found.

## Rules that apply to every test

- One behaviour per test. The name is an English sentence stating it:
  `rejects a date in the previous month`, never `should work` or `onSubmit`.
- UI text (Polish) goes in assertions, not in names: `shows the required-password
  message`, not `shows "Hasło jest wymagane"`. A reworded message must not leave a
  stale name behind. Exception: table-driven unit tests, whose names are generated
  from the same row as the assertion (see the unit test reference).
- Arrange, act, assert, separated by one blank line, no `// given` comments.
- Assert the outcome precisely: `toEqual`/`toBe` on whole values, exact spy arguments.
  No `toBeTruthy`, `toBeDefined` or "was called" alone.
- Test data comes from builders in `src/testing/builders`, showing only the values
  that matter to the test.
- Deterministic: no real clock, no timers, no dependence on the machine's timezone
  or on test order.
- Never delete or skip a failing test to get a step through; decide whether the test
  or the code is wrong and say which.

## Running the tests

The runner is Karma with Jasmine and headless Chrome until plan step C1 (Vitest).
Use the Node version the plan gives for the current phase (`nvm use`), and
`CHROME_BIN` set to the headless Chrome (see `~/.bashrc`).

```bash
pnpm run test:ci                                                   # what CI runs
pnpm exec ng test --watch=false --browsers=ChromeHeadless          # same, local Chrome sandbox
TZ=America/New_York pnpm exec ng test --watch=false --browsers=ChromeHeadless   # and east of UTC:
TZ=Pacific/Auckland pnpm exec ng test --watch=false --browsers=ChromeHeadless
```

Headless Chrome honours `TZ`. The local machine runs Europe/Warsaw; CI runs UTC.

Timezone runs (owner, A1): when a change touches dates, times or the framework, run the
suite in Europe/Warsaw (the restaurant's zone), America/New_York (west of UTC: a UTC
midnight is the previous local day) and Pacific/Auckland (UTC+13: local midnight is
the previous day in UTC). UTC is left to CI: there local time and UTC coincide, so the
bugs that mix them do not show. Other changes need Warsaw only. The three repeated runs
after changes to dialogs or promise chains are a separate check for flaky tests and
stay.

The editor may underline `describe`/`it`/`expect` in spec files: VS Code checks them
against `tsconfig.json`, which lacks the Jasmine types. The test build uses
`tsconfig.spec.json` and compiles fine. Ignore it until the Vitest migration.
