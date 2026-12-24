# Joint changes: progress

Work on `ROADMAP.md` section 1 on the branch `roadmap/joint-changes`, started 2026-12-24. One line per commit, newest last. Read this first when resuming. Reasons and details are in the commit messages.

## Order

1. Enum constant names on the wire
2. Error keys
3. Message keys
4. Statistics: month with its year, own restaurant only
5. News list end
6. Basket rules from the API
7. Payment start bound to the order
8. Letters from any language
9. Reservations of all restaurants, reservation slots, invoice VAT, invoice edits and stock
10. Reference data in the user's language
11. Login and session through the gateway

## Checks

Before every commit: `./mvnw -B clean verify` (run with `-T 4`, modules in parallel, every test) for a backend change, all parts of `pnpm run check` for a frontend change. A commit is only listed here after both it touches were green.

## The dictionary (change 10): proposed shape

Written before the code, from the owner's decisions of 2026-12-20 (a table per service schema through a shared module, PL and EN from the start, `Accept-Language` with Polish as fallback, meal types stay a table).

- **Table**, created by each service's own migration: `dictionary (dictionary_id, dictionary, code, language, text)`, unique on (dictionary, code, language), `language` checked to be `PL` or `EN`. Entries are listed in the order they were inserted (`dictionary_id`), so units keep kg, dag, g, l, ml.
- **Module** `shared/dictionary`, set up by auto-configuration in every service that depends on it:
  - `Language` (`PL`, `EN`) and `RequestLanguage`, the language of the current request;
  - `Dictionaries.texts(dictionary)`: the texts by code in the request's language, Polish where a code has no text in it;
  - a read-only entity, so a query can join a text (sorting employees by workstation);
  - a locale resolver that knows the two languages and takes Polish when the header is missing or names neither.
- **Business rows keep their id and foreign key.** `workstation` and `unit` stay as lists of codes (`workstation_id, code`); only their texts move to `dictionary`. The alternative, dropping both tables and storing the code in `employee`, `supply`, `good` and `meal_ingredient`, loses the foreign keys (a key on `dictionary` would need the language) and changes every id in the API. It can still follow later without touching the dictionary.
- **Code instead of text in the logic**: account roles hang on the workstation's code, unit conversion on the unit's code, which `menu` sends to `supply`. Today both compare Polish names or abbreviations.
- **API**: `{id, name}` as today, `name` in the request's language; units also carry `code`.
- **Rows someone added by hand** get the code `<TABLE>_<id>` in the migration and keep their text in both languages.
- **Meal types**: `name_pl` and `name_en` on `type`, both required and unique; dishes and season menus name their type by id, because the public pages pick dishes by the type's Polish name today, which a translated name would break.

## Commits

| Date | Commit | Decided, verified, found |
|---|---|---|
| 2026-12-24 | docs: start the progress file of the joint changes | Baseline green on `master` (`c44e785`): backend 847 tests, no warnings; frontend 68 spec files |
| 2026-12-24 | feat(mail): name the payment method in the order mail | Mail text stays Polish: the customer mail has no language. Unknown values pass through, so messages queued before the deployment still read well |
| 2026-12-24 | feat(menu)!: name seasons by constant instead of polish text | Not listed by name in the roadmap row, but needed so `wire-names.ts` can go. The migration was tested on a V2 schema holding all four Polish names |
| 2026-12-24 | feat(order)!: send and read enums by their constant names | Order lists, active orders and `?type=` use `OrderType` too. Checked on the old code: Jackson ignored the wrongly typed `@JsonCreator`s and read the labels through `@JsonValue`, so statistics did work. The payment method line in the text sent to PayU and PayPal now says PAYU or PAYPAL |
| 2026-12-24 | feat!: read and send the backend's enums by their constant names | Found and fixed: the backend sent active restaurant orders as `Restaurant`, the app knew only `W restauracji` and threw, so the dashboard list failed on them. The orders list showed the raw `Restaurant`, now `W restauracji`; the payment method chart showed raw `CASH` |
| 2026-12-24 | fix(menu)!: name ingredient errors by their path in the request | Rule for every service: the key is the path of the field in the request body. The messages no longer start with the row's number. Removed an exception that nothing threw |
| 2026-12-24 | fix(order)!: name refused dishes by the orders field | Sold-out and invalid dishes come under `orders` |
| 2026-12-24 | fix: read the backend's error keys without renaming them | Found and fixed by the new key: a refusal of the dishes showed under the submit button of the order details. `ErrorUtility.fieldErrors` keeps its rename parameter, now without callers (its test would have to go with it) |
| 2026-12-24 | feat(gateway)!: refuse too many attempts with a message key | `{"error": "errors.tooManyAttempts"}` |
| 2026-12-24 | feat!: answer refusals with message keys in four services | Rule: `errors.<subject>.<rule>`, one key per meaning across the services; field paths unchanged |
| 2026-12-24 | feat!: answer refusals with message keys in menu, order and supply | Sold-out dishes come as `orders[i].dishId`: the frontend names the dish. Found and fixed: the text of a PayU or PayPal failure (with the provider's address and answer) was shown to the customer; it is only logged now. Chart titles and axis texts are keys too, because they were the last Polish texts on the wire apart from reference data and mails |
| 2026-12-24 | feat!: show the backend's message keys in the user's language | `messageText` and its spec are gone (the roadmap's end of this change). Specs answer with keys and assert on the same Polish texts; messages no real rule gives have test keys in `src/testing/backend-messages.ts`. A one-off check found every key of the backend in both files. Texts with typos that specs assert on are kept as they were |
| 2026-12-24 | fix(employee): read the employee's id after the last hyphen of the username | Found while looking for a manager's restaurant: employees with a double first name could not log in at all |
| 2026-12-24 | feat(order)!: take a statistics month with its year | Period of a month: `yyyy-MM`; day and year unchanged |
| 2026-12-24 | feat(employee): tell a signed-in employee their own restaurant | The username comes from the token's `preferred_username`; the principal stays the Keycloak id, because the logs write it |
| 2026-12-24 | feat(order): keep statistics to the employee's own restaurant | Decided: all six statistics endpoints, not only the chart, and waiters too (they see today's figures on the dashboard). One more call to the employee service per request; without that service the statistics fail closed |
| 2026-12-24 | feat(statistics)!: choose a month together with its year | Checked in New York and Auckland too. Look: one more list when a month is chosen |
| 2026-12-24 | feat(news)!: tell when a page of the public news is the last | Decided: a `last` flag, not a total, because the list only needs to know whether to offer more |
| 2026-12-24 | fix(news): keep the order of news of the same day | Found while testing the last page |
| 2026-12-24 | feat(news)!: end the news list from the backend's last flag | The frontend's copy of the page size is gone |
| 2026-12-24 | feat(order)!: hold online orders to the restaurant's minimum | Decided: the minimum stays, per restaurant. The roadmap says the backend has none, but the restaurant's `minimalDeliveryPrice` was there, only unused. The fee counts towards it, as in the basket today. Found and fixed: an order without dishes was accepted. Backend 898 tests |
| 2026-12-24 | feat(basket)!: take the delivery fee and the minimum from the restaurant | Basket row done. No look change for a restaurant with 5 zł and 30 zł. Frontend green (67 spec files) |
| 2026-12-24 | feat(order)!: start a payment only with the reserved order's secret | Decided: POST with `{secret}` instead of a GET with a header or a query parameter (masked in logs, no gateway CORS change). PayU's payment start is no longer outside the security filters, only its notification is. Orders reserved before the deployment have no secret: their payment cannot be started again, they expire within the payment deadline. Found and fixed: unknown orders were a 500. Backend 904 tests |
| 2026-12-24 | feat(order)!: send the reserved order's secret with the payment start | Payment row done. The secret lives only in memory for the one request. Frontend green (67 spec files) |
| 2026-12-24 | fix: accept letters of any language in names and addresses | Decided: the apostrophe stays allowed in streets ("Rue de l'Église"). Checked live on a throwaway Keycloak 26.8.2: usernames in Cyrillic, Greek or Chinese are refused, `żaneta-2` and `zoë-3` accepted, hence the login `employee-<id>` for such names. Left: a city of two words or with a hyphen (Nowy Sącz, Bielsko-Biała) and names under three letters are still refused. Backend 1027 tests |
| 2026-12-24 | fix: accept letters of any language in the forms' names and addresses | Letters row done. Frontend green (67 spec files) |
| 2026-12-24 | fix: accept cities of several words in addresses | Found while changing the letters. A restaurant in such a city could not even be saved. Backend 1067 tests |
| 2026-12-24 | fix: accept cities of several words in the address forms | Frontend green (67 spec files) |
| 2026-12-24 | feat(restaurant)!: offer reservation slots within the opening hours | Decided: opening hours up to midnight or past it count, but only slots starting on the chosen day are offered; the same opening and closing hour means closed. Found and fixed: a reservation blocked the same table in other restaurants; a taken slot was reported under `email`; a booking without tables was accepted. Left: two bookings sent at the same moment can still both get the slot |
| 2026-12-24 | feat(restaurant): tell the restaurant of each listed reservation | The day's bounds are half-open, so a reservation at midnight is listed. Backend 1087 tests. Left: managers and waiters can read orders, reservations and invoices of any restaurant, only statistics are limited to their own |
| 2026-12-24 | feat(reservations): list the reservations of all restaurants | Reservation rows done (all restaurants, slots). Decided: the view is wanted, because the other worker lists already offer all restaurants. The spec that expected the request to choose a restaurant now expects the list. Checked in New York and Auckland too. Look: one more column, only for all restaurants |
| 2026-12-24 | fix(supply): move the stock with the edits of an invoice | Decided: the stock follows edits by the difference; the API does not change. A taken-back good whose stock was switched to an inconvertible unit is left as is. Found and fixed: a refused edit lost the invoice's goods. Backend 1093 tests |
| 2026-12-24 | feat(supply): tell which goods of an invoice have a different VAT | Decided: a VAT that differs is flagged, never refused or overwritten (an invoice is the seller's document); tolerance 0.02 is a setting. Verified: full backend, 1111 tests. |
| 2026-12-24 | feat(invoices): show the backend's VAT flag and use its rates | The two invoice rows leave the roadmap. Verified: full frontend, 1234 tests. Found: the frontend's TaxType was a numeric enum while the wire has letters; now a union of the letters. |
| 2026-12-24 | docs: propose the shape of the dictionary module | Decided: workstations and units keep their tables as lists of codes, for the foreign keys; the reasons are in the section above |
| 2026-12-24 | feat(dictionary): add the shared module of texts by language | Backend 1123 tests with the next commit. The language is resolved once per request by the module's locale resolver |
| 2026-12-24 | feat(employee): name workstations in the user's language | Migration tested on a V2 schema with two workstations added by hand: they keep their name in both languages |
| 2026-12-24 | fix(supply): keep the unit of small, fine and emptied stocks | Found while moving the units to codes; three tests failed before. Backend 1126 tests. Data: a liquid already stored as 0 g has to be set to a volume unit by hand |
| 2026-12-24 | feat(menu): give units a code and a name in the user's language | Backend 1131 tests with the next commit |
| 2026-12-24 | feat(supply)!: convert units by code and name them in the user's language |  |
| 2026-12-24 | feat(menu)!: name meal types per language and dishes' types by id | Decided: both names required, no fallback, so no group of dishes has a borrowed name. Types added by hand keep their Polish name in English until someone edits them. Backend 1143 tests |
| 2026-12-24 | feat(menu)!: edit meal types in both languages and find dishes by type id | Found: a type added by hand has no section on the public menu and no tab on the order page (as before). Frontend green, 67 spec files |
| 2026-12-24 | feat: load reference data again when the language changes | Change 10 done: dictionary row removed from ROADMAP. Each of the four pages has a test; three of them were seen failing with the reload removed, the supply page's was written after that run. New finding (section 2): hand-added meal types have no public section |
| 2026-12-24 | feat(employee): tell the signed-in employee who they are | Change 11 started. The name now comes from the employee's row, not from the Keycloak account; an account without an employee gets 404. Backend 1149 tests green |
| 2026-12-24 | feat(gateway): sign employees in with Keycloak and keep their tokens | Read first: the Spring Security 7.2 and Gateway 5.1 docs and, where they are silent, the 7.2.1 sources. Decided: tokens per session, not Spring's default per user (a second login would replace the first one's); Keycloak's addresses written out, not discovered, so the gateway starts while Keycloak is down; CSRF only for requests with the session cookie, so customers and PayU need no token; the gateway checks no roles, the services do; logout answers 204 with the address, since a script cannot follow a redirect to Keycloak; starting a login limited to 30 per 10 minutes. 15 tests against a fake Keycloak; each of 11 deliberate breaks was caught. The script was run twice against a real throwaway Keycloak 26.8.2. Backend 1164 tests green |
| 2026-12-24 | fix(gateway): let employees without an e-mail sign in on Keycloak's page | Found in the live run: the first login stopped on Keycloak's profile page. Checked live after the change. Only the script and the README changed |
| 2026-12-24 | feat(login)!: sign in on Keycloak's page and keep no token in the browser | Decided: /login stays as a page with one button instead of going to Keycloak at once, so a login that keeps failing cannot go round in circles and a logout has somewhere to land; a failed logout no longer pretends to work (the cookie would still be valid) but says so and stays, which changes two specs of the old behaviour. The specs of the login form and of the bearer header went with their subjects. 9 deliberate breaks caught by tests, a tenth (stale session kept) showed as an endless redirect. Checked live on a private stack of all nine services, Keycloak 26.8.2, PostgreSQL, RabbitMQ and Mailpit with a real browser: login, wrong password, forged callback, reload, CSRF 403, logout, a new waiter's first login; and with that session employees, workstations, meal types, meals, orders with their secret, stock, reservation slots, invoices with VAT and differences, statistics by restaurant, mails, the 429. Every migration ran on that empty PostgreSQL. Frontend green, 66 spec files |
| 2026-12-24 | fix(footer): load no details while no restaurant is chosen | Found in the live run. The new test fails without the fix. Frontend green, 66 spec files |
| 2026-12-24 | feat(employee)!: drop the password login | The specs of the removed login went with it; both addresses are now in the test of refused endpoints. Checked live: after the script the password grant is refused and the service account still gets its token. Backend 1153 tests green |
| 2026-12-24 | feat(login): give Keycloak's login page the app's look and languages | Change 11 done, section 1 empty. Checked live with a browser (login, wrong password, logout) on Keycloak 26.8.2. The page's language is the browser's, not the one chosen in the app |
| 2026-12-24 | fix(menu): widen the meal types dialog for its two languages | Found in the before/after screenshots at 1400 px of 20 page states against a master build. Identical: menu, contact, main page, news (1/255 noise), employees, worker news, menu editor, orders and an order's details, invoices, restaurant, supply, reservations of one restaurant. Different on purpose: login page, types dialog, reservations of all restaurants, the month's year list, the VAT warning; the dashboard only in its clock. Frontend green, 66 spec files |
| 2026-12-24 | refactor(login): remove the texts of the old login's refusals | Checked first that neither side names the keys. Frontend green, 66 spec files |
| 2026-12-24 | docs: close the progress file of the joint changes | Section 1 of the roadmap is done |

## Needs the owner

1. **Keycloak, once per realm** (README, one-time steps; needs a Keycloak admin): `docker compose up -d` recreates Keycloak's container with the login theme; run `dev/keycloak-employee-service-account.sh` again (switches off the old password login) and `dev/keycloak-gateway-client.sh`; put the `gateway` client's secret into `GATEWAY_KEYCLOAK_CLIENT_SECRET`. Without these nobody can log in.
2. **Data**: check each restaurant's minimum order (the backend enforces it now) and the English names of meal types added by hand (they start with the Polish name).
3. **Payments**: PayU and PayPal sandbox credentials and a public `ORDER_SERVICE_PUBLIC_URL`; a payment was never started against a real provider here.
4. **Decision to confirm**: workstations and units keep their tables as code lists beside the `dictionary` table (reasons in the section above).
5. **Release**: backend and frontend together, since the wire format changed on both sides.
6. The smoke test, ROADMAP.md section 6.

## Left for later

Nothing of section 1 is left. New findings are in ROADMAP.md, sections 2 to 4.

Not checked live, only by tests: payments, the token refresh after a token's real expiry, the frontend's Docker image, the owner's own realm and sample data (the live checks ran on a private stack with a fresh realm and empty databases).
