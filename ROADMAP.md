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
| `@angular/animations` | Deprecated since Angular 20.2; only ngx-charts still needs it (with `@angular/platform-browser-dynamic`), hence one lint exception for `provideAnimations()`. Drop all three when ngx-charts moves off them (still needed by 25.0.4, the newest on 2026-12-25) |

## 3. Backend only

From the backend migration's plan (section 9) and progress file, checked against `migration/spring-boot-4` on 2026-12-23 after F3 (`f0a4a82`). Done there and left out: PayPal's v1 SDK (now the Orders API v2), the hard-coded Feign URLs, inline `ObjectMapper` and `RestTemplate` (no `RestTemplate` or `TestRestTemplate` is left), the security configuration copied into six services (one shared module), uploads checked by extension (checked by content), and the Dockerfiles (layered images for `linux/arm64`, see section 4).

- Metrics: every service has them on its management port, but nothing collects them; a Prometheus and Grafana need memory the server may not have.
- Architecture: whether Eureka and nine separately deployed services still earn their cost for an application of this size (and on one small server, see section 4).
- Employees and Keycloak: the realm user `admin` (it holds `realm-admin`) is no longer used by any service; delete it or keep it as a person's admin login (owner).
- Small things found on the way (2026-12-25): a new restaurant that names a table without an id gets a 500 instead of a 400 (the app always sends the id); the ingredients in a dish's details have no fixed order; `spring.jpa.open-in-view` is on by default, so a request keeps its database connection while it calls another service.
- Tokens are checked for their issuer, not their audience: decided to leave it, since every service reads only its own client's roles, so a token without them opens nothing.
- File storage (waits for a need): a failed delete after the commit leaves the file behind (logged, not retried); a table for file metadata waits for the first files that need ownership or several references (invoice files, employee documents); object storage would be a second implementation of `FileStorage`.
- Rate limit and login sessions (waits for a second gateway): kept in memory per gateway; a restart ends the sessions, and with more than one gateway each has its own (Spring Session with Redis then). The session refresh expects Keycloak's default of reusable refresh tokens ("Revoke Refresh Token" off): parallel requests may renew with the same one.
- Dependencies: two third-party warnings to watch on upgrades: Hibernate Validator's `HV000271` for Spring Cloud Gateway's own `GatewayProperties.routes`, and the JDK's `sun.misc.Unsafe` warning caused by Lombok during compilation.

## 4. Deployment

The setup is in `restaurantservice/compose.server.yaml` and `restaurantservice/deploy/`, described under "Server" in the backend's README. It ran on a development machine with throwaway secrets: the whole stack over HTTPS, login, calls between services, mails, backup. What needs the owner:

- A server: the plan is an Oracle Cloud Always Free Arm VM (2 OCPUs, 12 GB). The limits add up to about 8 GB, the stack used 4 GB at rest. The images were run only on `linux/amd64`.
- Two DNS names and their TLS certificates (Caddy asks Let's Encrypt for them, which needs ports 80 and 443 open).
- The secrets in the server's `.env`, the Keycloak steps, real payment accounts, and a nightly `deploy/backup.sh` whose folder is fetched to another machine.
- With real payments: check that PayU receives the buyer's address (`customerIp`), not the proxy's.
- Mail: messages that keep failing land in the queues `failed.reservation` and `failed.order`; someone has to look at them.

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
- **Added meal types** (sections 2 to 4): a type added in the menu editor gets a section on the public menu, a link in the header's menu and a tab on the order page once a dish of it is on the current season's menu, in both languages, and loses them with its last dish, the first six types too; a renamed type shows its new name there. A new picture and a new order (the arrows) from the types dialog show on all three; the first six types keep their pictures until then; a link from the header scrolls to its section.
- **Server setup** (sections 2 to 4): the README's section "Server" from start to finish on the real server; the admin console opens only through the tunnel; a restart of the machine brings everything back; a backup made there restores into an empty volume.
- **Names** (sections 2 to 4): an order, a reservation and an employee named Jo O'Brien, Anna Maria and one with the typographic apostrophe (’) a phone inserts; Keycloak accepts the employee's name and the login with a hyphen in place of the space or apostrophe.
- **Confirmation mails** (sections 2 to 4): the mail of a reservation and of an order look as before, with the logo, and are in English for a guest who uses the app in English; also for an order paid by PayU or PayPal.
- **Letters of any language** (joint changes): an order and a reservation for a name and a street with letters outside Polish and a 0 ("10 Lutego"); an employee with a Cyrillic first name gets the login `employee-<id>` and can log in.
- **Reservations** (joint changes): the hours offered follow the restaurant's opening hours of that weekday (a day open past midnight too) and today's past hours are gone; a booked table disappears from the hours it overlaps; the worker page lists all restaurants' reservations with their restaurant when an admin chooses "Wszystkie".
- **Large groups** (sections 2 to 4): the hours offered for a group of nine or more come at once, and the booking takes the fewest tables that seat them.
- **Calls between services** (sections 2 to 4, HTTP interface clients instead of OpenFeign): with everything running, an order that takes stock, an invoice with a new good, a new employee and a news item each reach the other service through Eureka; an order with a sold-out dish still names the dish.
- **Own restaurant only** (sections 2 to 4): signed in as a manager and as a waiter, open the dashboard, orders, reservations, invoices, supply and employees, and in each open, add, change and remove something; an admin does the same with one restaurant and with "Wszystkie". The restaurant and the supply service ask the employee service for it now, as the order service did.
- **Administrators** (sections 2 to 4): a manager who gives an employee the administrator position gets the reason by that field, and cannot edit or dismiss an administrator.
- **Dates and times** (sections 2 to 4): opening hours on the contact page, in the footer and on the restaurant form (change one, save, reload); a reservation made for a day and hour shows that day and hour to the worker and in the mail; a shift added and moved in the employee's calendar; employment dates, an invoice's dates, the day filters of orders, invoices and news; a day's chart; once in Safari, which loads the `Temporal` polyfill.
- **Position and account** (sections 2 to 4): an employee moved to another restaurant appears in that one's list; a cook made a waiter gets a login and password on the page after saving and can sign in; a waiter made a manager sees the manager's pages after signing in again; an employee made a cook or inactive can no longer sign in.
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
- **Logs**: with a non-`dev` profile the lines are ECS JSON with a `traceId` shared by the gateway, the calls between services and the RabbitMQ messages, and contact data shows as `***`.
