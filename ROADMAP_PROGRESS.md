# Roadmap sections 2 to 4: progress

Work on `ROADMAP.md` sections 2 to 4 on the branch `roadmap/sections-2-to-4`, which starts from `roadmap/joint-changes` (reviewed separately, see `JOINT_CHANGES_PROGRESS.md`). One line per commit, newest last. Read this first when resuming. Reasons and details are in the commit messages.

## Order

1. Small backend fixes: malformed numbers, day bounds, orders per hour, unpaid orders, ingredient order, stock given back, Keycloak's answer, unused unit check, contact text in the logs
2. Reservations: simultaneous bookings, the table search for large groups
3. Access to one's own restaurant only
4. Names with hyphens, apostrophes and two letters (both sides)
5. Mail templates
6. Frontend: typos, axis numbers, hand-added meal types
7. Dependencies and build: passay, Instancio, unused imports
8. HTTP interface clients instead of OpenFeign (done before step 3, which needed new clients)
9. Virtual threads, health and metrics
10. Deployment: server profile, compose file, Keycloak in production mode, backups
11. Dates as `Temporal`, the largest and only in the frontend, so last

## Checks

Before every commit: `./mvnw -B clean verify` for a backend change, all parts of `pnpm run check` for a frontend change (with the New York and Auckland runs where dates are touched).

## Commits

| Date | Commit | Decided, verified, found |
|---|---|---|
| 2026-12-25 | docs: start the progress file of roadmap sections 2 to 4 | Baseline green: 1153 backend tests, 66 frontend spec files |
| 2026-12-25 | fix(order): count every order on its own day | Half-open bounds in every order query. Two tests failed before. Commented-out queries removed |
| 2026-12-25 | fix(order): show all hours of the day in the orders per hour chart | Decided: 24 hours, not the opening hours, since the chart is also shown for all restaurants at once and needs no other service |
| 2026-12-25 | fix(order): roll back unpaid orders without meals too | The new test fails without the change |
| 2026-12-25 | fix(order): name an unreadable parameter instead of the statistics period | New key errors.request.parameterInvalid; its texts follow in the next frontend commit |
| 2026-12-25 | fix(menu): list a dish's ingredients in a fixed order | Found: every ingredient list ended with a comma |
| 2026-12-25 | fix(menu): give back the stock of a refused order dish by dish | The new test fails without the change |
| 2026-12-25 | refactor(supply): remove the unused check of several units |  |
| 2026-12-25 | fix(employee): report an account that keycloak refuses |  |
| 2026-12-25 | fix(mail): keep the text of contact messages out of the logs | Decided: masked like the contact data; the message itself arrives by mail |
| 2026-12-25 | fix(restaurant): let only one of two simultaneous bookings have a table | Both new tests fail without the change. Decided: a row lock on the tables, no constraint, since the bookings of a table may touch but not overlap |
| 2026-12-25 | fix(restaurant): find the tables of a large group without trying every order | Found: the old search also missed better choices (three cases of the new test fail on it, one times out) |
| 2026-12-25 | refactor: call the other services through http interface clients | Moved before the access step, which needs new clients. The tracing test now finds the other service by name through the load balancer; new tests for how a refusal and a failure are told apart. Not checked against a running Eureka. The time limits also apply to the Keycloak and PayPal clients, which had none |
| 2026-12-25 | refactor(logging): remove the logging of feign calls | PayloadFeignLogger and its tests are gone with the library; the same cases are tested for RestClient. The log lines now start with Call instead of Feign |
| 2026-12-25 | feat: limit managers and waiters to the data of their own restaurant | Decided: the check stays in the controllers, where the statistics had it, so the scheduled jobs and calls inside a service need no signed-in person. A reservation without tables belongs to no restaurant and is not found any more |
| 2026-12-25 | fix(employee): let only an administrator manage administrators | Found while working on the access rules. The new test fails without the check. The text of errors.workstation.administratorOnly follows in the frontend commit. Found and left (ROADMAP section 3): a changed position does not change the Keycloak role |
| 2026-12-25 | feat: accept short and joined first names and surnames | Decided: spaces too (van der Berg, Anna Maria) and the typographic apostrophe phones insert; one rule for both names |
| 2026-12-25 | feat(app): accept short and joined first names and surnames | 66 spec files green. The specs' too short names are one letter now |
| 2026-12-25 | fix(app): show managers and waiters only their own restaurant |  |
| 2026-12-25 | fix(app): correct three typos in the Polish messages |  |
| 2026-12-25 | feat(menu): let anyone read the meal types | Needed for the sections of hand-added meal types |
| 2026-12-25 | fix(mail): build the confirmation mails from templates | Compared by eye with the old HTML: same texts, layout and styles. Checked and no bug: a line break in the contact form's subject adds no mail header (ten cases tried; the mail library folds it). Decided: Lombok classes in the other services become records only when they are changed anyway, so the row is gone |
| 2026-12-25 | fix(app): let nine people book a table | Found while reading the reservation page. The new test fails without the change |
| 2026-12-25 | fix(app): write the chart axis numbers in the app's language | Left: the numbers in the charts' tooltips stay in the browser's locale; the library offers no formatter for the line chart's |
| 2026-12-25 | feat(app): show added meal types on the public pages | Decided: an added type without dishes stays hidden, its section has the dimmed table image, and the header's dropdown keeps the six. 1400 px before and after: the same except that all dots of the section navigation show from the start, not only the first. Visual snapshots removed from the roadmap: they compare pixels and fonts differ between machines, so they would fail without a fault; before and after screenshots per change do the job |
| 2026-12-25 | test: create test data with instancio instead of easy-random | 17 test files; 1286 tests as before |
| 2026-12-25 | build(employee): move to passay 2 | The existing password test covers the rules |
| 2026-12-25 | build: fail on unused imports | Decided: only unused imports, no formatter; one would rewrite nearly every file and hide the history. Tried with an import added by hand: the build fails and names it |
| 2026-12-25 | perf: serve requests on virtual threads | Not measured under load. The gateway is reactive and keeps its event loop |
| 2026-12-25 | feat: report the health of every service | Metrics are on a separate port on a server only (compose.server.yaml) |
| 2026-12-25 | feat: add a profile for a server | Decided: one file for the shared settings instead of a copy per profile. Started both profiles in containers |
| 2026-12-25 | feat: add the setup of a server | Decided: Caddy as the proxy, since it renews certificates by itself. Ran the whole stack with throwaway secrets: start in 15 s, 4 GB, login over HTTPS, a reservation and its mail, a new employee named Anna Maria O’Brien, an invoice, 600 requests from 120 clients, spoofed X-Forwarded-For ignored by the rate limit, backups. Found and fixed: behind nginx the app kept the old address of a recreated gateway. Not checked: arm64, real certificates, PayU's customerIp |
| 2026-12-25 | fix(order): list the active orders of all restaurants | a component test fails without it |
| 2026-12-25 | fix(order): give the calls to payu time limits | test with a server that does not answer |
| 2026-12-25 | fix(employee): keep the account in step with the position | decided: inactive counts as dismissed; checked live at the end: waiter, administrator, manager, cook, waiter, inactive and active again against a real Keycloak |
| 2026-12-25 | feat(app): show the login of an employee whose new position has one | the page test covers it |
| 2026-12-25 | feat: take and send days and opening hours as what they are | decided: changed on the wire first, so that the frontend's Temporal types fit; between this commit and the frontend's ones the reservation and opening hours do not work together |
| 2026-12-25 | refactor(app): hold opening hours as Temporal times | follows the backend's times without a day |
| 2026-12-25 | refactor(app): hold calendar days as Temporal dates | an unreadable typed date blocks saving as before |
| 2026-12-25 | refactor(app): hold the restaurant's clock times as Temporal date-times | found: the reservations page judges today and what has started by the browser's clock (fixed next) |
| 2026-12-25 | fix(app): judge reservations by the restaurant's clock | two tests, failing before in UTC and New York |
| 2026-12-25 | refactor(app): hold moments as Temporal instants | all tests also in New York and Auckland; 14 pages identical at 1400 px, natively and on the polyfill (browser without Temporal); done in slices by kind, not adapters then stores then pipes, so that each commit works |
| 2026-12-25 | fix(employee): save an employee's new restaurant | the component test fails without it; three small findings added to ROADMAP.md section 3 |
| 2026-12-26 | refactor: declare collections by their interface | Found in review. The only two in all modules, tests included |
| 2026-12-26 | refactor(menu): keep a meal type's names in a row per language | Found in review: a column per language. V5, not on `master` yet, now puts the names in `type_name` directly; the API sends and takes `names` by language. Needs the frontend commit below |
| 2026-12-26 | refactor(dictionary): let the enum alone define the languages | The `CHECK` on the language is gone from the three `dictionary` tables, in the migrations themselves, which are not on `master` yet |
| 2026-12-26 | refactor(app): keep every language's settings in one place | A language is one entry in `languages.ts` and its text file. The types dialog draws a field for each language, with one placeholder text |
| 2026-12-26 | refactor(shared): read a refused dish in one place | Found in review: menu and order held the same handler, exception and test |
| 2026-12-26 | refactor(security): check access to a restaurant's data in the services | Asked for in review: the controllers checked it, so another caller of a service could skip it |
| 2026-12-26 | refactor(language): give the languages a module of their own | For services that need the language but have no `dictionary` table |
| 2026-12-26 | feat(mail): write the confirmations in the guest's language | Decided: Thymeleaf stays, with one template per mail and the texts in `messages*.properties`. An online order keeps its language (V3), since a payment is confirmed without the guest's request. Amounts in the Polish mail now have a comma |

## Checked at the end

The whole stack in containers with throwaway secrets, through the public gateway: opening hours, a reservation asked for, booked and listed by day, its mail, the order filter's day, a day's chart, a shift, and the account of an employee through six changes of position. Removed afterwards.

## Needs the owner

- The steps in `JOINT_CHANGES_PROGRESS.md`; `dev/keycloak-gateway-client.sh` now also turns on the protection against guessed passwords, so it is worth running again.
- Accounts of people whose position was changed before this branch: their Keycloak role is still the old one. Saving the employee does not repair it, since only a change of position does; compare the two lists once.
- The server and everything in `ROADMAP.md` section 4.
- Decisions: Eureka and nine services, the realm user `admin` (`ROADMAP.md` section 3).
- The smoke tests in `ROADMAP.md` section 6, once in Safari because of the `Temporal` polyfill.

## Left for later

- `ROADMAP.md` section 1: the chart titles and axis labels, added after this work was planned.
- `@angular/animations`: waits for ngx-charts.
- The small findings, metrics collection, file storage and shared sessions in `ROADMAP.md` section 3.
- Not checked: `linux/arm64`, real certificates, real payments, PayU's `customerIp`, restoring a backup made by `deploy/backup.sh`.
