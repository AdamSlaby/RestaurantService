# Roadmap: changes still needed after the migrations

What is left to change in RestaurantService once the Angular 22 migration (`migration/angular-22`, `restaurant-app/`) and the Spring Boot 4 migration (`migration/spring-boot-4`, `restaurantservice/`) are merged. Collected from both migration plans on 2026-12-23; their plans and progress files are deleted at the end of each migration, so this file keeps what they found.

Joint changes come first: each needs a backend part and a frontend part, released together. Then work for one side only, deployment, what is recorded for later, and the smoke test that closes it all.

## 1. Joint changes (backend and frontend)

| Change | Backend part | Frontend part | Order |
|---|---|---|---|
| Message keys instead of Polish messages | Validation and refusal messages become translation keys, in every service and in the gateway's `429` text (`Zbyt wiele prób…`) | Add the keys to `pl.json` and `en.json`; `{{ message \| translate }}` replaces the temporary `messageText` pipe, which goes | Backend first, frontend in the same release |
| Enum constant names on the wire | `PaymentMethod`, `PeriodType`, `OrderType`, `ChartName` travel by Polish labels (`@JsonValue`, `fromValue`); send and read the constant names (`CASH`, `DAY`, `ONLINE`, `SOLD_DISH_INCOME`) and drop the labels | Remove `service/wire-names.ts` and the conversions in the order, statistics and menu services; the labels are already translation keys | Together; the frontend's conversions make the switch a one-file change |
| Reference data in the user's language (dictionary) | Decided, not started: one `dictionary` table per service schema through a shared module (dictionary, code, text, language), the language from `Accept-Language` with Polish as fallback; workstations, units and similar data; meal types stay a user-edited table with a name per language | The frontend already sends `Accept-Language`. Stores that load reference data once must load it again when the language changes | Backend first |
| Letters from any language in names and addresses | The `@Pattern`s for names, surnames, cities and streets accept only Polish letters; use Unicode letters (`\p{L}` with `UNICODE_CHARACTER_CLASS`). Also in the street pattern on both sides: `[… -.]` is a range that accepts `!"#$%&'()*+,`, and the digit 0 is refused ("ul. 10 Lutego") | The same patterns in `regex-pattern.ts` with `\p{L}` and the `u` flag in the shared required-and-pattern rule, in one `fix:` step | Backend first; a frontend alone would only move the refusal after sending |
| Login and session through the gateway (cookie login) | Decided (owner, 2026-12-14 and 2026-12-23): its own piece of work after both migrations, before production. The gateway becomes a backend for frontend: it signs employees in with the authorization code flow against Keycloak (employees sign in on Keycloak's login page, themed like the app), keeps the tokens on the server and refreshes them there, gives the browser an `HttpOnly`, `Secure`, `SameSite` session cookie, switches CSRF protection on in the same change, and relays the token to the services as today's `Authorization: Bearer`, so the services stay resource servers. Employee's `/login` and `/logout` and `LoginServiceImpl` (the password grant, removed in OAuth 2.1) go; afterwards switch off the `employee-service` client's direct access grants | The login form goes: redirect to Keycloak and back. No token in `localStorage` or in memory any more (any injected script can read them today); requests carry the session cookie and Angular's CSRF header (`HttpClient` supports the `XSRF-TOKEN` cookie out of the box); an expired session opens the login page | Together, larger work |
| Payment start bound to the order (option B) | Starting a payment (`GET /order/pay/paypal/{id}`, `GET /order/pay/payu/{id}`) is public and order numbers are sequential, so anyone can start a payment for someone else's unpaid order and then cancel it at the provider (PayPal's return and cancel callbacks are already bound to a key of their own). `POST /order/reserve` returns a random secret per order, stored with the order; starting a payment requires it and changes nothing without it | `payment.service.ts` sends only the order number (`payPayPal(orderId)`, `payPayU(orderId)`): keep the secret from the reserve answer and send it with the payment start | Together; decided (owner, 2026-12-16) to wait until both migrations are done |
| Statistics: month with its year | `POST /order/statistic/` takes a month number and applies it to the current year, so in January "Grudzień" means the coming December; accept `2026-12` | Send the year with the month; the month picker offers years | Together |
| Statistics: chart names | Charts are requested by their Polish titles, so correcting a title (the backend still spells "Zrobek") breaks the request; covered by the enum change above | The frontend already shows corrected labels | With the enum change |
| Statistics: own restaurant only | Check that a manager asks only for their own restaurant's statistics (`placeId`) | Nothing (the page no longer offers another restaurant) | Backend alone, listed for the contract |
| Error keys | The menu service keys ingredient errors as `ingredient[i].name`/`.unit` in its own handlers but `ingredients[i].amount` in validation; other keys follow the request classes (`phoneNr`, `address.city`, `unitId`) | The frontend renames keys per form; drop the renames once the backend uses one spelling agreed with the forms | Together |
| Basket rules from the API | Each restaurant has its own `deliveryFee` (restaurant service; order adds it to online orders); there is no minimum order value in the backend at all, so the frontend's 30 zł minimum is not enforced by anyone else. Expose the fee, for example with the restaurant's public details; if a minimum is wanted, add it (per restaurant or as a setting) and check it at `POST /order/reserve` | `BasketStore` takes them from the API instead of its fixed 5 zł fee and 30 zł minimum | Backend first |
| News list end | The public list returns pages of 5 without a total, so with a multiple of 5 news one more click returns an empty page; return the total or a `last` flag | End the list from that value | Together |
| Invoice VAT | `TaxType` (A–E) has no rates; the backend stores each good's VAT as sent. Put the rates on `TaxType` and check each good's VAT against net price × rate within a rounding tolerance (flag, not overwrite: a supplier's printed VAT is the legal amount) | Show the backend's flag; the frontend's own rates (A 23 %, B 8 %, C 5 %, D and E 0 %) go | Backend first |
| Invoice edits and stock | Adding an invoice adds its goods to the stock, editing one does not | Nothing, unless the API changes how edits are reported | Backend decides |
| Reservations of all restaurants | `GET /restaurant/reservation/list` without a restaurant returns every restaurant's reservations without saying where each is | Offer "Wszystkie" on the worker reservations page once the restaurant is in the answer | Backend first, if the view is wanted |
| Reservation slots | Available hours are slots from 10:00 to 20:00, one reservation length apart (the length is the setting `app.reservation.length`, 2 hours), whatever the opening hours; a conflict is checked only at the same start hour, and booking accepts any future time, also outside the offered slots and the opening hours | Show what the backend offers (no change unless the answer's shape changes) | Backend |

## 2. Frontend only

| Change | Why and how |
|---|---|
| Dates as `Temporal` | Decided (owner): after the backend merge, as its own phase. The backend's API now sends exactly Temporal's four kinds: moments as `Instant` with `Z`, restaurant wall-clock times without a zone, calendar dates `yyyy-MM-dd`, opening hours as times. `Temporal.Instant` (shown in Europe/Warsaw), `PlainDateTime`, `PlainDate`, `PlainTime` instead of `Date`; the polyfill (20 kB gzipped) loaded only where the browser lacks it. Order: the datepicker and timepicker adapters and the models, then the stores, then the formatting pipes (the only place that formats). The "fake UTC" `Z` on sent wall-clock times, the reading of zone-less strings as UTC and the order filter's day sent as UTC midnight go. Test against the real backend, with the timezone runs |
| `@angular/animations` | Deprecated since Angular 20.2; only ngx-charts still needs it (with `@angular/platform-browser-dynamic`), hence one lint exception for `provideAnimations()`. Drop all three when ngx-charts moves off them |
| Chart axis numbers | ngx-charts formats axis ticks in the browser's locale, not the app's language (the same below 1000) |
| Visual snapshots | A few Playwright snapshots of the style guide page, optional |

## 3. Backend only

From the backend migration's plan (section 9) and progress file, checked against `migration/spring-boot-4` on 2026-12-23 after F3 (`f0a4a82`). Done there and left out: PayPal's v1 SDK (now the Orders API v2), the hard-coded Feign URLs, inline `ObjectMapper` and `RestTemplate` (no `RestTemplate` or `TestRestTemplate` is left), the security configuration copied into six services (one shared module), uploads checked by extension (checked by content), and the Dockerfiles (layered images for `linux/arm64`, see section 4).

- Service calls: Spring Cloud OpenFeign is feature-complete; HTTP interface clients on `RestClient` are the current way. 8 `@FeignClient`s in 5 services (news, employee, menu, supply, order), all found through Eureka.
- Code: the mail service builds its HTML by string concatenation and inserts the customer's name unescaped (a template engine, or at least escaping); Lombok classes where records fit.
- Runtime: virtual threads instead of the capped Tomcat pool; Actuator, metrics (none of the services has Actuator today).
- Architecture: whether Eureka and nine separately deployed services still earn their cost for an application of this size (and on one small server, see section 4).
- Order times: day bounds are 00:00:00 exclusive (`> :from`) to 23:59:59 inclusive (`<= :to`), so an order at exactly midnight or in a day's last second is counted on neither day; use half-open bounds.
- Orders per hour chart: pre-filled 8:00–20:00, other hours appended at the end; fill all 24 hours or the opening hours, in order.
- Statistics enum parsing: the `@JsonCreator` of `PeriodType`, `ChartName` and `PaymentMethod` looks values up in `OrderType` (copied from it); check against a running backend, give each enum its own creator (or drop them with the enum change in section 1).
- Unpaid online orders: the check that rolls back unpaid PayU and PayPal orders fetches the meals with an inner join, so an order without meals is never checked (real orders always have meals).
- Menu: a meal's ingredients are joined into one string from a `Set`, so their order in `/dishes` and the meal views can change after a restart.
- Employees and Keycloak: the answer of the admin SDK's `users().create(...)` is neither checked nor closed, so a refused account is only noticed by the search that follows. The realm user `admin` (it holds `realm-admin`) is no longer used by any service; delete it or keep it as a person's admin login (owner).
- Tokens are checked for their issuer, not their audience; the roles per client limit what a token from another client can do.
- File storage: a failed delete after the commit leaves the file behind (logged, not retried); a table for file metadata waits for the first files that need ownership or several references (invoice files, employee documents); object storage would be a second implementation of `FileStorage`.
- Rate limit: kept in memory per gateway; with more than one gateway each counts on its own (Redis then).
- Logging: the contact form's free text is logged as written (owner to decide whether to mask it); with response payloads on (dev only) the login response shows Keycloak's `session_state`.
- Dependencies: passay 2.0.0 (a new major, the code uses 1.6.6); `easy-random` is unmaintained (17 test files; Instancio is the usual replacement); two third-party warnings to watch on upgrades: Hibernate Validator's `HV000271` for Spring Cloud Gateway's own `GatewayProperties.routes`, and the JDK's `sun.misc.Unsafe` warning caused by Lombok during compilation.
- Build: the compiler does not report unused imports (removed once with OpenRewrite); whether the build should enforce them and a formatter (for example Spotless) is open.

## 4. Deployment

- The frontend image serves the app and proxies `/api` to the gateway: set `API_GATEWAY` (inside the container; its `localhost` default works only with host networking) and `IMAGE_ORIGIN` (where the browser loads images from, for the Content-Security-Policy).
- The backend's `PUBLIC_URL` for images must be an address the browser reaches, for example the frontend's `/api` prefix (then `IMAGE_ORIGIN` is the app's own origin).
- HTTPS: the app calls `/api` on its own origin, so it is the server's TLS.
- Target from the backend plan: an Oracle Cloud Always Free Arm VM (2 OCPUs, 12 GB): nine Spring Boot JVMs, Keycloak and PostgreSQL share it; every image must exist for `linux/arm64`; uploaded images need a mounted volume and a backup.
- Backend images (F3): every service has a layered image on `eclipse-temurin:25-jre` for `linux/amd64` and `linux/arm64`, running as uid 1000 in UTC with the heap at 75 % of the container's memory (`JAVA_TOOL_OPTIONS`); still to do: a memory limit per container (nine JVMs and Keycloak in 12 GB), a compose file for the images, and volumes for news's and menu's `IMAGES_PATH` writable by uid 1000.
- Profiles: the services' `application.yaml` makes `dev` the active profile, and the settings of a running system (data source, ports, Keycloak, payments, the image folder) live only in `application-dev.yaml`; a server needs a profile of its own with those settings, so the logs are ECS JSON and response payloads and SQL statements stay out of them (all three are switched on only in `dev`).
- Keycloak, once on the real realm: run `dev/keycloak-order-service-account.sh` and `dev/keycloak-employee-service-account.sh` with a Keycloak admin, then copy the two clients' secrets into `ORDER_KEYCLOAK_CLIENT_SECRET` and `EMPLOYEE_KEYCLOAK_CLIENT_SECRET` (README, one-time steps); the old variables `EMPLOYEE_KEYCLOAK_USERNAME`, `EMPLOYEE_KEYCLOAK_PASSWORD`, `ORDER_KEYCLOAK_USERNAME` and `ORDER_KEYCLOAK_PASSWORD` can go from `.env`. Check whether brute-force detection is on in the realm.
- Settings for the server's addresses: `FRONTEND_ORIGIN` (the gateway's CORS), `EUREKA_HOSTNAME`, `PUBLIC_URL` (images), `ORDER_SERVICE_PUBLIC_URL` (PayU's notification and PayPal's return addresses; PayU must reach it from the internet), `FRONTEND_URL`, `MAIL_FROM` and `MAIL_RESTAURANT_ADDRESS`.
- Behind a reverse proxy: put its address into `GATEWAY_TRUSTED_PROXIES`, then check again that PayU receives the buyer's address (`customerIp`) and that the rate limit counts clients, not the proxy.
- Eureka stays without authentication; it must not be reachable from outside (decided, G3).
- Mail: messages that keep failing land in the queues `failed.reservation` and `failed.order`; someone has to look at them.
- Backups: `dev/backup-sample-data.sh` writes the six schemas, Keycloak's database and the image folders; the server needs the same regularly, kept away from the server.

## 5. Later

Recorded, not planned (owner, 2026-12-23): for when there is time.

- Phone, postal code, PESEL, bank account and NIP for foreign users: a business decision first. Today both sides accept only the Polish forms: a Polish phone number (`+48`/`0048` or none and nine digits), a postal code `NN-NNN`, a PESEL for every employee (eleven digits and its checksum), a 26-digit NRB account, a ten-digit NIP without checksum, house numbers without diacritics. Changing them is a joint change: the backend's rules first, then the frontend's in the same release.

## 6. Smoke test against the real backend

Done by the owner once the changes above are finished (owner, 2026-12-23), on `ng serve` and on the Docker image, with the backend running. Collected from the Angular 22 migration's steps, which no automated test could replace.

Click through every area: restaurant selection, menu, order with basket and order form, reservation, contact, login, dashboard, employees, employee details with the schedule calendar, news, menu management, orders, supply, invoices, statistics charts, logout. Above all:

- **Forms** (all moved to signal forms): login, contact, reservation, the order form, employee details and schedule, news, menu management with an existing meal's ingredients, invoices, restaurant, supply. Each with a rule refused by the backend, to see its message placed by the right field.
- **Session**: login, logout, an expired session (opens the login page), and the role-guarded worker pages for admin, manager and waiter.
- **ng-bootstrap parts**: datepickers, dropdowns, tooltips, dialogs, the season menus' accordion (open, close, add and remove a dish), paging in the worker lists.
- **Charts**: every statistics chart (ngx-charts), the dashboard chart; also whether the backend reads the statistics enums at all (its `@JsonCreator` of `PaymentMethod`, `PeriodType` and `ChartName` looks values up in `OrderType`'s table).
- **Look changed on purpose** (phase H and later): the dashboard's stat icons and check, the worker top bar with the language switcher (also at narrow widths with the menu open), the footer's opening hours, the dish list's dot leaders, the basket's smaller text and +/− icons, the news links' size, the heroes between 800 and 1200 px, the calendar and sort-arrow icons, the dialogs' 10 px corners, the main page's background image, every icon (Font Awesome 7), the chart legend "Legenda".
- **Languages**: switch to English and back on a public and a worker page; the requests carry `Accept-Language`; the backend's messages (still Polish sentences) show as they are; a datepicker opened after a switch; dates, times and amounts in the English format; the choice remembered after a reload.
- **Payments**: PayPal and PayU sandbox from the order form open the provider's page (the redirect allowlist), and a cash order is accepted.
- **Repeated public writes**: four contact messages in a row give the gateway's "Zbyt wiele prób" message.
- **Docker image**: the Content-Security-Policy blocks nothing (browser console), images from the backend load (`IMAGE_ORIGIN`), `/licenses/fonts/…` is served, the contact form's sending text shows while a message is on its way.

The backend part, open since the Spring Boot 4 migration's steps D10, E and S6 (Spring Boot 4.2 on Java 25 against PostgreSQL with Flyway):

- **Setup**: restore the newest sample-data backup into an empty volume (`dev/restore-sample-data.sh`), do the README's one-time Keycloak steps (both realm scripts, both secrets), start everything with `docker compose up -d` and the nine services.
- **Accounts**: create an employee for each of Administrator, Menedżer and Kelner and log in with the shown password; rename one and dismiss one (their Keycloak accounts follow); a cook gets no account.
- **Orders**: a cash order, a PayU order with the notification (needs the public `ORDER_SERVICE_PUBLIC_URL`, for example through ngrok) and a PayPal order with its approval, each with the stock going down, and a cancelled payment bringing it back; the confirmation mails arrive.
- **Images**: upload a meal and a news image (JPEG, PNG, WebP), see them served through the gateway with long caching, replace and delete them.
- **Time**: a day's statistics and the dashboard's "today" around midnight Polish time count each order on its Polish day.
- **Logs**: with a non-`dev` profile the lines are ECS JSON with a `traceId` shared by the gateway, the Feign calls and the RabbitMQ messages, and contact data shows as `***`.
