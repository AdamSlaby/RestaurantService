# Roadmap: changes still needed after the migrations

What is left to change in RestaurantService once the Angular 22 migration (`migration/angular-22`, `restaurant-app/`) and the Spring Boot 4 migration (`migration/spring-boot-4`, `restaurantservice/`) are merged. Collected from both migration plans on 2026-12-23; their plans and progress files are deleted at the end of each migration, so this file keeps what they found.

Joint changes come first: each needs a backend part and a frontend part, released together. Then work for one side only, deployment, what is recorded for later, and the smoke test that closes it all.

## 1. Joint changes (backend and frontend)

The first set is done on the branch `roadmap/joint-changes`; what each change needs in a smoke test is in section 6. Still to do:

| Change | Why and how |
|---|---|
| Chart titles and axis labels in the frontend | The backend sends each chart's `name`, `Xlabel` and `Ylabel` as translation keys, but they are fixed per chart and the frontend already knows the chart: it sends `chartName`, and the dashboard always shows orders per hour. Titles are also defined twice (`shared.chartName` and `statistics.chart.title`). Backend: both chart endpoints answer only the data points (`series`). Frontend: one typed record from `ChartName` to the title and axis keys, used by the statistics page and the dashboard; one set of title keys stays. The labels must follow the loaded chart, not the chosen one, because the old chart stays on screen until the new answer arrives. Update the frontend README's language section, which describes the backend's chart keys |

## 2. Frontend only

| Change | Why and how |
|---|---|
| Dates as `Temporal` | Decided (owner): after the backend merge, as its own phase. The backend's API now sends exactly Temporal's four kinds: moments as `Instant` with `Z`, restaurant wall-clock times without a zone, calendar dates `yyyy-MM-dd`, opening hours as times. `Temporal.Instant` (shown in Europe/Warsaw), `PlainDateTime`, `PlainDate`, `PlainTime` instead of `Date`; the polyfill (20 kB gzipped) loaded only where the browser lacks it. Order: the datepicker and timepicker adapters and the models, then the stores, then the formatting pipes (the only place that formats). The "fake UTC" `Z` on sent wall-clock times, the reading of zone-less strings as UTC and the order filter's day sent as UTC midnight go. Test against the real backend, with the timezone runs |
| `@angular/animations` | Deprecated since Angular 20.2; only ngx-charts still needs it (with `@angular/platform-browser-dynamic`), hence one lint exception for `provideAnimations()`. Drop all three when ngx-charts moves off them |
| Chart axis numbers | ngx-charts formats axis ticks in the browser's locale, not the app's language (the same below 1000) |
| Visual snapshots | A few Playwright snapshots of the style guide page, optional |
| Typos in Polish texts | Three messages in `pl.json` (`errors.dish.notFound`, `errors.openingHours.fromRequired`, `errors.news.notFound`), kept because specs assert them; correct both together |
| Hand-added meal types | The public menu and the order page show the six meal types the database starts with (by id); a type added in the menu editor is shown on neither. Decide whether every type gets a section, then read the sections from `/menu/types` |

## 3. Backend only

From the backend migration's plan (section 9) and progress file, checked against `migration/spring-boot-4` on 2026-12-23 after F3 (`f0a4a82`). Done there and left out: PayPal's v1 SDK (now the Orders API v2), the hard-coded Feign URLs, inline `ObjectMapper` and `RestTemplate` (no `RestTemplate` or `TestRestTemplate` is left), the security configuration copied into six services (one shared module), uploads checked by extension (checked by content), and the Dockerfiles (layered images for `linux/arm64`, see section 4).

- Names: a first name takes only letters, three or more (no "Anna-Maria", no "Jo"), a surname one hyphen but no apostrophe ("O'Brien"); both sides agree, so it is a joint change.
- Order service: every malformed number in an address (`/pay/payu/abc`) is answered with the statistics key `errors.statistics.periodInvalid`, because one handler takes every `NumberFormatException`; no page sends one.
- Service calls: Spring Cloud OpenFeign is feature-complete; HTTP interface clients on `RestClient` are the current way. 8 `@FeignClient`s in 5 services (news, employee, menu, supply, order), all found through Eureka.
- Code: the mail service builds its HTML by string concatenation and inserts the customer's name unescaped (a template engine, or at least escaping); Lombok classes where records fit.
- Runtime: virtual threads instead of the capped Tomcat pool; Actuator, metrics (none of the services has Actuator today).
- Architecture: whether Eureka and nine separately deployed services still earn their cost for an application of this size (and on one small server, see section 4).
- Order times: day bounds are 00:00:00 exclusive (`> :from`) to 23:59:59 inclusive (`<= :to`), so an order at exactly midnight or in a day's last second is counted on neither day; use half-open bounds.
- Orders per hour chart: pre-filled 8:00–20:00, other hours appended at the end; fill all 24 hours or the opening hours, in order.
- Unpaid online orders: the check that rolls back unpaid PayU and PayPal orders fetches the meals with an inner join, so an order without meals is never checked (real orders always have meals).
- Reservations: two bookings sent at the same moment can both get the same table (check and insert are not guarded by a lock or a constraint). The search for the best tables of a large group tries every order of the tables, so its time explodes with many small tables and a large number of guests, on a public endpoint without an upper limit of guests.
- Access: only the statistics are limited to a manager's or waiter's own restaurant; orders, reservations, invoices and employees of every restaurant can be read with any of these roles.
- Menu: a meal's ingredients are joined into one string from a `Set`, so their order in `/dishes` and the meal views can change after a restart.
- Employees and Keycloak: the answer of the admin SDK's `users().create(...)` is neither checked nor closed, so a refused account is only noticed by the search that follows. The realm user `admin` (it holds `realm-admin`) is no longer used by any service; delete it or keep it as a person's admin login (owner).
- Menu: undoing a refused order's stock pairs meals and amounts by their position in an unordered query, so the wrong amounts could be given back; pair them by id.
- Supply: the check of several unit ids at once has no caller left and can go.
- Tokens are checked for their issuer, not their audience; the roles per client limit what a token from another client can do.
- File storage: a failed delete after the commit leaves the file behind (logged, not retried); a table for file metadata waits for the first files that need ownership or several references (invoice files, employee documents); object storage would be a second implementation of `FileStorage`.
- Rate limit and login sessions: kept in memory per gateway; a restart ends the sessions, and with more than one gateway each has its own (Spring Session with Redis then). The session refresh expects Keycloak's default of reusable refresh tokens ("Revoke Refresh Token" off): parallel requests may renew with the same one.
- Logging: the contact form's free text is logged as written (owner to decide whether to mask it).
- Dependencies: passay 2.0.0 (a new major, the code uses 1.6.6); `easy-random` is unmaintained (17 test files; Instancio is the usual replacement); two third-party warnings to watch on upgrades: Hibernate Validator's `HV000271` for Spring Cloud Gateway's own `GatewayProperties.routes`, and the JDK's `sun.misc.Unsafe` warning caused by Lombok during compilation.
- Build: the compiler does not report unused imports (removed once with OpenRewrite); whether the build should enforce them and a formatter (for example Spotless) is open.

## 4. Deployment

- The frontend image serves the app and proxies `/api` to the gateway: set `API_GATEWAY` (inside the container; its `localhost` default works only with host networking) and `IMAGE_ORIGIN` (where the browser loads images from, for the Content-Security-Policy).
- The backend's `PUBLIC_URL` for images must be an address the browser reaches, for example the frontend's `/api` prefix (then `IMAGE_ORIGIN` is the app's own origin).
- HTTPS: the app calls `/api` on its own origin, so it is the server's TLS. The session cookie is `Secure`: without HTTPS a browser keeps it only on `localhost`.
- Target from the backend plan: an Oracle Cloud Always Free Arm VM (2 OCPUs, 12 GB): nine Spring Boot JVMs, Keycloak and PostgreSQL share it; every image must exist for `linux/arm64`; uploaded images need a mounted volume and a backup.
- Backend images (F3): every service has a layered image on `eclipse-temurin:25-jre` for `linux/amd64` and `linux/arm64`, running as uid 1000 in UTC with the heap at 75 % of the container's memory (`JAVA_TOOL_OPTIONS`); still to do: a memory limit per container (nine JVMs and Keycloak in 12 GB), a compose file for the images, and volumes for news's and menu's `IMAGES_PATH` writable by uid 1000.
- Profiles: the services' `application.yaml` makes `dev` the active profile, and the settings of a running system (data source, ports, Keycloak, payments, the image folder) live only in `application-dev.yaml`; a server needs a profile of its own with those settings, so the logs are ECS JSON and response payloads and SQL statements stay out of them (all three are switched on only in `dev`).
- Keycloak, once on the real realm: run `dev/keycloak-order-service-account.sh`, `dev/keycloak-employee-service-account.sh` and `dev/keycloak-gateway-client.sh` (with the server's `FRONTEND_ORIGIN`) with a Keycloak admin, then copy the three clients' secrets into `ORDER_KEYCLOAK_CLIENT_SECRET`, `EMPLOYEE_KEYCLOAK_CLIENT_SECRET` and `GATEWAY_KEYCLOAK_CLIENT_SECRET` (README, one-time steps); the old variables `EMPLOYEE_KEYCLOAK_USERNAME`, `EMPLOYEE_KEYCLOAK_PASSWORD`, `ORDER_KEYCLOAK_USERNAME` and `ORDER_KEYCLOAK_PASSWORD` can go from `.env`. Check whether brute-force detection is on in the realm.
- Settings for the server's addresses: `FRONTEND_ORIGIN` (the gateway's CORS, and where a login comes back to), `EUREKA_HOSTNAME`, `PUBLIC_URL` (images), `ORDER_SERVICE_PUBLIC_URL` (PayU's notification and PayPal's return addresses; PayU must reach it from the internet), `FRONTEND_URL`, `MAIL_FROM` and `MAIL_RESTAURANT_ADDRESS`.
- Behind a reverse proxy: put its address into `GATEWAY_TRUSTED_PROXIES`, then check again that PayU receives the buyer's address (`customerIp`) and that the rate limit counts clients, not the proxy.
- Eureka stays without authentication; it must not be reachable from outside (decided, G3).
- Mail: messages that keep failing land in the queues `failed.reservation` and `failed.order`; someone has to look at them.
- Keycloak's login page: the theme folder `dev/keycloak-themes` must reach the server's Keycloak (mounted at `/opt/keycloak/themes`), and Keycloak must run with `start` and its public address, not `start-dev`.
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
- **Charts**: every statistics chart (ngx-charts), the dashboard chart; the comparison and payment method charts name their values in the app's language.
- **Enum names** (joint changes): a restaurant order in the dashboard's active orders (the list failed on it before), the order types in the orders list, the payment method in an order's details and in the confirmation mail, the season menus after `V3` has renamed the stored seasons.
- **Error keys** (joint changes): a meal with an ingredient or unit the backend refuses shows the message in that ingredient's row; an order with a sold-out dish names the dish and the reason (customer's order form and worker's order details).
- **Statistics** (joint changes): a month of last year; a manager's and a waiter's dashboard and a manager's charts for their own restaurant (the order service asks the employee service for it), an admin's for one and for all restaurants.
- **News list** (joint changes): with exactly five news, no "Wczytaj więcej" under them.
- **Basket** (joint changes): the fee and the minimum are the chosen restaurant's own (change them on its page and reopen the order page); check that each stored restaurant has a sensible minimum, since the backend enforces it now.
- **Letters of any language** (joint changes): an order and a reservation for a name and a street with letters outside Polish and a 0 ("10 Lutego"); an employee with a Cyrillic first name gets the login `employee-<id>` and can log in.
- **Reservations** (joint changes): the hours offered follow the restaurant's opening hours of that weekday (a day open past midnight too) and today's past hours are gone; a booked table disappears from the hours it overlaps; the worker page lists all restaurants' reservations with their restaurant when an admin chooses "Wszystkie".
- **Invoices** (joint changes): the VAT filled in follows the backend's rates; a VAT typed over it by more than 0.02 is saved and named in a yellow note, also when the invoice is opened again; a changed quantity, a removed and an added good change the supply by the difference.
- **Reference data** (joint changes): workstations (employees), units (menu, supply, invoices) and meal types in both languages, also right after a switch without a reload; the menu editor's types dialog with a Polish and an English name, each required; a renamed type keeps its section on the public menu. Workstations, units or types added by hand to the database keep their one text in both languages until someone translates them. Menu and supply are deployed together (units are converted by code); a liquid stored with 0 g needs its unit set by hand on the supply page.
- **Login through Keycloak** (joint changes): run `dev/keycloak-gateway-client.sh` first. A login with the shown password of a new admin, manager and waiter; a wrong password (Keycloak's own message); the browser's storage holds no token and the `SESSION` cookie is `HttpOnly`; a reload keeps the session and the chosen restaurant, a second tab too; a logout asks for the password again; after 30 idle minutes, or after a restart of the gateway, the next click opens the login page; the customer pages keep working in a browser with an ended session; Safari on `http://localhost` (it may refuse the `Secure` cookie without HTTPS).
- **Look changed on purpose** (phase H and later): the dashboard's stat icons and check, the worker top bar with the language switcher (also at narrow widths with the menu open), the footer's opening hours, the dish list's dot leaders, the basket's smaller text and +/− icons, the news links' size, the heroes between 800 and 1200 px, the calendar and sort-arrow icons, the dialogs' 10 px corners, the main page's background image, every icon (Font Awesome 7), the chart legend "Legenda".
- **Languages**: switch to English and back on a public and a worker page; the requests carry `Accept-Language`; the backend's messages (now keys) show in the chosen language, chart titles and axes too; a datepicker opened after a switch; dates, times and amounts in the English format; the choice remembered after a reload.
- **Payments**: PayPal and PayU sandbox from the order form open the provider's page (the redirect allowlist; the payment start carries the reserved order's secret), and a cash order is accepted.
- **Repeated public writes**: four contact messages in a row give the gateway's "Zbyt wiele prób" message.
- **Docker image**: the Content-Security-Policy blocks nothing (browser console), images from the backend load (`IMAGE_ORIGIN`), `/licenses/fonts/…` is served, the contact form's sending text shows while a message is on its way.

The backend part, open since the Spring Boot 4 migration's steps D10, E and S6 (Spring Boot 4.2 on Java 25 against PostgreSQL with Flyway):

- **Setup**: restore the newest sample-data backup into an empty volume (`dev/restore-sample-data.sh`), do the README's one-time Keycloak steps (both realm scripts, both secrets), start everything with `docker compose up -d` and the nine services.
- **Accounts**: create an employee for each of Administrator, Menedżer and Kelner and log in with the shown password; rename one and dismiss one (their Keycloak accounts follow); a cook gets no account.
- **Orders**: a cash order, a PayU order with the notification (needs the public `ORDER_SERVICE_PUBLIC_URL`, for example through ngrok) and a PayPal order with its approval, each with the stock going down, and a cancelled payment bringing it back; the confirmation mails arrive.
- **Images**: upload a meal and a news image (JPEG, PNG, WebP), see them served through the gateway with long caching, replace and delete them.
- **Time**: a day's statistics and the dashboard's "today" around midnight Polish time count each order on its Polish day.
- **Logs**: with a non-`dev` profile the lines are ECS JSON with a `traceId` shared by the gateway, the Feign calls and the RabbitMQ messages, and contact data shows as `***`.
