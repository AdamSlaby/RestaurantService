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
| Login without the password grant | Login posts credentials to the backend, which uses Keycloak's password grant (removed in OAuth 2.1); move to Authorization Code with PKCE | The login form goes; redirect to Keycloak and back, with the token handling that follows | Together, larger work |
| Session tokens out of `localStorage` | Issue the session as `httpOnly`, `Secure`, `SameSite` cookies | Stop storing tokens in `localStorage` (any injected script could read them today). Keeping only the access token in memory is not an option before refresh works: employees would be logged out on every reload | With or after the login change |
| Token refresh | Offer refresh through the API (or with the cookies above) | The refresh token is stored but used only at logout, so an expired access token logs the employee out; refresh it before it expires | With the token changes |
| Statistics: month with its year | `POST /order/statistic/` takes a month number and applies it to the current year, so in January "Grudzień" means the coming December; accept `2026-12` | Send the year with the month; the month picker offers years | Together |
| Statistics: chart names | Charts are requested by their Polish titles, so correcting a title (the backend still spells "Zrobek") breaks the request; covered by the enum change above | The frontend already shows corrected labels | With the enum change |
| Statistics: own restaurant only | Check that a manager asks only for their own restaurant's statistics (`placeId`) | Nothing (the page no longer offers another restaurant) | Backend alone, listed for the contract |
| Error keys | The menu service keys ingredient errors as `ingredient[i].name`/`.unit` in its own handlers but `ingredients[i].amount` in validation; other keys follow the request classes (`phoneNr`, `address.city`, `unitId`) | The frontend renames keys per form; drop the renames once the backend uses one spelling agreed with the forms | Together |
| Basket rules from the API | The delivery fee and the minimum order value are configuration on the backend; the restaurant already has its own `deliveryFee`. Expose both, for example with the restaurant's public details | `BasketStore` takes them from the API instead of its fixed 5 zł fee and 30 zł minimum | Backend first |
| News list end | The public list returns pages of 5 without a total, so with a multiple of 5 news one more click returns an empty page; return the total or a `last` flag | End the list from that value | Together |
| Invoice VAT | `TaxType` (A–E) has no rates; the backend stores each good's VAT as sent. Put the rates on `TaxType` and check each good's VAT against net price × rate within a rounding tolerance (flag, not overwrite: a supplier's printed VAT is the legal amount) | Show the backend's flag; the frontend's own rates (A 23 %, B 8 %, C 5 %, D and E 0 %) go | Backend first |
| Invoice edits and stock | Adding an invoice adds its goods to the stock, editing one does not | Nothing, unless the API changes how edits are reported | Backend decides |
| Reservations of all restaurants | `GET /restaurant/reservation/list` without a restaurant returns every restaurant's reservations without saying where each is | Offer "Wszystkie" on the worker reservations page once the restaurant is in the answer | Backend first, if the view is wanted |
| Reservation slots | Available hours are fixed slots 10:00–20:00 every two hours whatever the opening hours, and booking accepts any future time | Show what the backend offers (no change unless the answer's shape changes) | Backend |

## 2. Frontend only

| Change | Why and how |
|---|---|
| Dates as `Temporal` | Decided (owner): after the backend merge, as its own phase. The backend's API now sends exactly Temporal's four kinds: moments as `Instant` with `Z`, restaurant wall-clock times without a zone, calendar dates `yyyy-MM-dd`, opening hours as times. `Temporal.Instant` (shown in Europe/Warsaw), `PlainDateTime`, `PlainDate`, `PlainTime` instead of `Date`; the polyfill (20 kB gzipped) loaded only where the browser lacks it. Order: the datepicker and timepicker adapters and the models, then the stores, then the formatting pipes (the only place that formats). The "fake UTC" `Z` on sent wall-clock times, the reading of zone-less strings as UTC and the order filter's day sent as UTC midnight go. Test against the real backend, with the timezone runs |
| `@angular/animations` | Deprecated since Angular 20.2; only ngx-charts still needs it (with `@angular/platform-browser-dynamic`), hence one lint exception for `provideAnimations()`. Drop all three when ngx-charts moves off them |
| Chart axis numbers | ngx-charts formats axis ticks in the browser's locale, not the app's language (the same below 1000) |
| Visual snapshots | A few Playwright snapshots of the style guide page, optional |

## 3. Backend only

From the backend migration's list of improvements (its plan, section 9), checked against `migration/spring-boot-4` on 2026-12-23 (`dc8252b7`); items already done there are left out (PayPal's v1 SDK replaced by the Orders API v2, the hard-coded Feign URL, inline `ObjectMapper` and `RestTemplate`):

- Service calls: Spring Cloud OpenFeign is feature-complete; HTTP interface clients on `RestClient` are the current way. 8 `@FeignClient`s in 5 services (news, employee, menu, supply, order), all found through Eureka.
- Code: the mail service builds its HTML by string concatenation and inserts the customer's name unescaped (a template engine, or at least escaping); Lombok classes where records fit.
- Runtime: virtual threads instead of the capped Tomcat pool; Actuator, metrics.
- Architecture: whether Eureka and nine separately deployed services still earn their cost for an application of this size (and on one small server, see section 4).
- Delivery: Dockerfiles built from a prebuilt jar; buildpacks or multi-stage builds.
- Order times: day bounds are 00:00:00 exclusive to 23:59:59 inclusive, so an order at exactly midnight or in a day's last second is counted on neither day; use half-open bounds.
- Orders per hour chart: pre-filled 8:00–20:00, other hours appended at the end; fill all 24 hours or the opening hours, in order.
- Statistics enum parsing: the `@JsonCreator` of `PeriodType` and `ChartName` returns `OrderType` constants (copied from `OrderType`); check against a running backend, give each enum its own creator (or drop them with the enum change in section 1).

## 4. Deployment

- The frontend image serves the app and proxies `/api` to the gateway: set `API_GATEWAY` (inside the container; its `localhost` default works only with host networking) and `IMAGE_ORIGIN` (where the browser loads images from, for the Content-Security-Policy).
- The backend's `PUBLIC_URL` for images must be an address the browser reaches, for example the frontend's `/api` prefix (then `IMAGE_ORIGIN` is the app's own origin).
- HTTPS: the app calls `/api` on its own origin, so it is the server's TLS.
- Target from the backend plan: an Oracle Cloud Always Free Arm VM (2 OCPUs, 12 GB): nine Spring Boot JVMs, Keycloak and PostgreSQL share it; every image must exist for `linux/arm64`; uploaded images need a mounted volume and a backup.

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
