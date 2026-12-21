# Mutation check

Coverage does not show whether a test can fail. This check does: break the production
code in the smallest way that breaks the behaviour in the test's name, confirm that
test fails, and restore the code.

## 0. When to run it

Each mutation costs a rebuild and a test run. The whole suite took about 20 seconds at
step 0.6 and 2½–5 minutes by the end of 0.7 (some 740 tests); running only the spec
under check (`ng test --include`, section 3) takes about 16 seconds a run at 0.7, where
at 0.6 it was no faster than the whole suite. Karma's watch mode saved only about a
quarter. On Vitest (C1) the whole suite takes about a minute and one spec a few seconds,
so the sampling below is to be reviewed (plan step C1). So far the owner limits how
often it runs:

| Commit | Check |
|---|---|
| Test commit (`test:`), new or changed tests | Full check with the script: one mutation per test, report table |
| Fix that turns a `// BUG?` test around (`fix:`) | No mutations. Run the suite once with the old production code (test changes kept): every rewritten and new test must fail; one that passes there trivially gets a manual check against a partial fix. This run is what proves the `// BUG?` tests whose fix was decided in advance (see below) |
| Small fix that adds one or two tests (a11y names, a label) | One manual check: undo the fix, run once, confirm the new tests fail, restore |
| Only names or comments of tests changed | None |

How many mutations in a full check (owner's decision, until the Vitest switch in plan
step C1; review it then, when a rebuild is much faster):

- At most one mutation per test.
- Table-driven validation tests (one generated `it` per rule): mutate two rows per table,
  one "missing" rule and one format rule. Each row asserts its own message, which only
  its validator produces; the two rows prove that the table and its helper work.
- Table-driven server-error tests (one generated `it` per backend field, the message under
  its field): mutate two rows per table, each by leaving one field out of the form's
  server-error table (owner, G4).
- Every other test and every accessibility test keeps its mutation.
- A `// BUG?` test whose fix the owner has already decided (to come in the next fix
  commit) gets no mutation: it lives only until that commit, and the fix commit's run
  against the old code proves it with the real fix (owner's decision, 2026-12-15).
- A `// BUG?` test that stays unfixed, or whose fix is not decided yet, keeps its
  mutation (its likely fix): nothing else proves it.

Do not batch several mutations into one run (owner's decision): a test could then fail
because of another mutation in the batch. Run a long check in the background and
prepare the report meanwhile.

## 1. Choose one mutation per test

The mutation must break exactly the behaviour the test names, the way a real bug would:

| Test says | Typical mutation |
|---|---|
| groups digits in fours | `i += 4` → `i += 3` |
| rejects a missing value | the empty-value branch returns `null` |
| notifies subscribers | delete the `next(...)` / notify call |
| stores the day at midnight UTC | build local midnight instead (`new Date(y, m - 1, d)`) |
| accepts a value with check digit 0 | drop the final `% 10` |
| a `// BUG?` test | apply the likely fix |

Rules:

- The mutated code must compile. Under strict TypeScript, removing a null check often
  needs a non-null assertion (`date!`), otherwise the build fails and proves nothing.
- One mutation may serve several tests when it breaks each of their behaviours, but
  every test must be listed under a mutation that targets it.
- If no realistic mutation can make a test fail, the test is weak or redundant: change
  its input (for example put a letter where it replaces a `0` digit) or drop it.
- If a behaviour is enforced twice (a pattern check and arithmetic that also rejects),
  a single mutation cannot fail the test. That is acceptable; say so in the report.

## 2. Write the mutations file

Keep it outside the repository (the session scratchpad). Test names are full names:
every `describe` name and the `it` name joined by spaces (the script turns Vitest's
`Describe > it` into this form).

```json
[
  {"tests": ["personIdValidator (PESEL) accepts 85031210020, a valid PESEL whose check digit is 0"],
   "desc": "drop the final % 10",
   "file": "src/app/validators/pesel-validator.ts",
   "old": "!== (10 - sum) % 10;", "new": "!== (10 - sum);"}
]
```

`old` must occur exactly once in the file; include surrounding text when needed.

## 3. Run it

From `restaurant-app/`, with the plan's Node version active and `CHROME_BIN` set:

```bash
. ~/.nvm/nvm.sh && nvm use         # the Node version in .nvmrc
python3 -I .claude/skills/writing-tests/scripts/mutate.py /path/to/mutations.json --out /path/to/results.json \
  --cmd "pnpm exec ng test --watch=false --browsers=ChromeHeadless --include=src/app/<path>/<page>.component.spec.ts"
```

Run only the spec(s) whose tests the mutations name (owner's decision at 0.7: the whole
suite made a check of a dozen mutations take some 40 minutes, the spec alone under 4).
Several specs: one `--include` per spec, or a glob such as
`--include='src/app/worker-pages/invoice-page/**/*.spec.ts'`. The whole suite still runs,
green, before the commit (the timezone runs), so the check needs only the named tests.

The script first checks that those tests are green, then applies each mutation alone,
runs them, and restores the file byte for byte. It prints the report table and exits non-zero if any test survived or any
mutation was invalid. Do not edit production files while it runs.

For more than a few mutations, run it in the background. If it is stopped before it
ends (a stopped task, a killed shell), the mutation it was running stays in the file:
check `git diff` on production code and restore that file before anything else.

Set `MUTATION_TEST_CMD` or `--cmd` to change the test command (needed after the
Vitest migration, together with the failed-test pattern in the script).

## 4. Report

Paste the printed table into the step report. Every row must say `yes`. Afterwards,
`git status` must show no change to production code.
