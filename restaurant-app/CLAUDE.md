# restaurant-app

Angular frontend of RestaurantService. The Spring backend in `../restaurantservice`
is read-only reference for work in this folder.

## Migration in progress

The app is being migrated from Angular 13 to 22 step by step.
At the start of every session read `MIGRATION_PLAN.md` (the plan and the working
agreement in its section 1) and `MIGRATION_PROGRESS.md` (what is done, decided and
found), run `git log --oneline -15` and `git status`, and continue from the first step
not marked done. One step at a time; stop after each step for the owner's review.

## State

For any work on state (a page's loading, filters, sorting, paging, saving or removing,
a shared store, an effect, switching a component to OnPush), use the `signal-stores`
skill in `.claude/skills/signal-stores`. It holds the approved store shapes and the rules
of what goes into a store and what stays in the component.

## Forms

For any work on a form (a field, a validation rule or message, backend validation errors,
a datepicker, timepicker or select, moving a form to signal forms), use the `signal-forms`
skill in `.claude/skills/signal-forms`. It holds the approved form shape and what a
form's tests and migration report must cover.

## Effects

Each `effect()` lives in its own private method named for what it keeps in step with
the signals it reads (for example, filling a form with the item just loaded). The
constructor only calls these methods; no effect body is written inline.

## Tests

For any work on tests (writing, changing or reviewing `*.spec.ts`, helpers or builders
under `src/testing`, running the suite, the mutation check), use the `writing-tests`
skill in `.claude/skills/writing-tests`. It holds the approved conventions, the
reference examples and the mutation check script.
