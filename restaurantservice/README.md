# Restaurant service backend

Nine Spring Boot services behind a Spring Cloud Gateway, registered in Eureka, secured by Keycloak, on Java 25 with Spring Boot 4.2.1 and Spring Cloud 2026.0.1. Each service keeps its data in its own PostgreSQL schema; mails go out through RabbitMQ.

## Requirements

- Java 25: Temurin 25.0.5.1, the version in `.sdkmanrc` (`sdk env` switches to it); the Maven wrapper brings Maven
- Docker with Compose
- A RabbitMQ broker (a CloudAMQP instance) for `mail`, `restaurant` and `order`

## Modules

| Module | Port | What it does |
|---|---|---|
| `eureka` | 8761 | Service registry |
| `gateway` | 9000 | The only entry point: routes `/<service>/**` to the services, CORS for the frontend, the employees' login and session, a rate limit on the public write endpoints, Swagger UI for all services |
| `mail-service` | 9995 | The contact form, and the confirmations of reservations and orders it receives through RabbitMQ, in the guest's language; the texts are in `messages*.properties` |
| `news-service` | 9996 | News with images |
| `restaurant-service` | 9998 | Restaurants, opening hours, tables and reservations |
| `employee-service` | 9997 | Employees, workstations and schedules; their Keycloak accounts |
| `menu-service` | 9994 | Meals with images, ingredients, meal types, units and the season menus |
| `supply-service` | 9993 | Invoices and the stock of each restaurant |
| `order-service` | 9992 | Online and restaurant orders, payments by PayU and PayPal, statistics |

The libraries under `shared/` are plain jars that a service adds as a dependency; each configures itself through Spring Boot's auto-configuration:

- `language`: the languages of the application, and the one a request asks for with `Accept-Language`, Polish when it names neither.
- `dictionary`: reference data (workstations, units) with its Polish and English texts from the service's `dictionary` table, in the request's language.
- `file-storage`: images on disk, named by a UUID, their type detected from the content, written and deleted together with the database transaction. The pictures the first meal types start with come inside the menu service (`src/main/resources/type-images`) and are served from the same address; browsers keep them for a year, so a changed picture needs a new file name and a migration.
- `time`: the UTC clock and the business zone (`app.time.zone`) for "now" and "today".
- `service-clients`: reads another service's refusal of a dish, so that it is passed on with its place in the order; the service registers the handler for its clients itself.
- `logging`: one masked log line per request, outgoing call and RabbitMQ message, structured as ECS JSON, with trace ids.
- `security`: the Keycloak resource server setup, the realm's roles and the `401` and `403` answers; a service contributes only its own `AuthorizationRules`.
- `security-test` and `test-database`, for tests only: security switched off in the `test` profile, the shared authorization test methods, and PostgreSQL in Testcontainers.

The root `pom.xml` is the parent of every module and holds every version.

## Configuration

Every secret and every value that differs per machine comes from environment variables. `.env.example` lists them; copy it to `.env` (git-ignored) and fill it in. A commented line has a default that works locally: leave it commented unless the value differs, because an empty value replaces the default.

Compose reads `.env` by itself. The services only see real environment variables, so load the file into the shell that starts them:

```
set -a; . ./.env; set +a
```

| Group | Variables | Notes |
|---|---|---|
| Infrastructure | `EUREKA_URL`, `EUREKA_HOSTNAME`, `KEYCLOAK_URL`, `KEYCLOAK_ISSUER`, `DB_HOST`, `POSTGRES_PORT` | Defaults for a local setup |
| | `RABBITMQ_ADDRESSES` | Required, the broker of `mail`, `restaurant` and `order` |
| Addresses | `FRONTEND_ORIGIN` (the app's address in the browser: the gateway's CORS and where a login comes back to), `GATEWAY_TRUSTED_PROXIES` (proxies whose `X-Forwarded-For` the gateway trusts), `PUBLIC_URL` (where the browser loads images from), `ORDER_SERVICE_PUBLIC_URL` (PayU's notification and PayPal's return addresses), `FRONTEND_URL` (where payments send the customer back), `IMAGES_PATH` (the image folder) | Defaults for a local setup |
| Databases | `POSTGRES_PASSWORD`, `KEYCLOAK_DB_USERNAME`, `KEYCLOAK_DB_PASSWORD`, and `<SERVICE>_DB_USERNAME`, `<SERVICE>_DB_PASSWORD` for `NEWS`, `RESTAURANT`, `EMPLOYEE`, `MENU`, `SUPPLY` and `ORDER` | Secrets |
| Keycloak clients | `GATEWAY_KEYCLOAK_CLIENT_SECRET`, `EMPLOYEE_KEYCLOAK_CLIENT_SECRET`, `ORDER_KEYCLOAK_CLIENT_SECRET` | Secrets, copied from Keycloak, see below |
| Mail | `MAIL_HOST`, `MAIL_PORT` | Gmail's SMTP by default |
| | `MAIL_USERNAME`, `MAIL_PASSWORD` | Secrets |
| | `MAIL_FROM`, `MAIL_RESTAURANT_ADDRESS` (the contact form's recipient) | `MAIL_USERNAME` by default |
| Payments | `PAYPAL_API_URL`, `PAYU_API_URL`, `PAYU_POS_ID`, `PAYU_CLIENT_ID` | The providers' sandboxes by default |
| | `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYU_MD5_KEY` (PayU's second key), `PAYU_CLIENT_SECRET` | Secrets |

## Local infrastructure

`compose.yaml` runs PostgreSQL 18 and Keycloak 26. PostgreSQL holds one database `restaurant` with a schema per service (`news`, `restaurant`, `employee`, `menu`, `supply`, `orders`), each owned by that service's role (`*_DB_USERNAME`, `*_DB_PASSWORD`), which can reach no other schema; and a database `keycloak` for Keycloak, owned by the role in `KEYCLOAK_DB_USERNAME`. The superuser's password is `POSTGRES_PASSWORD`; `POSTGRES_PORT` (default 5432) is the local port.

First start, with an empty volume: restore the sample data (see below) before Keycloak and the services start. The backup holds Keycloak's database too, with the realm, its clients, their secrets and the users.

```
docker compose up -d postgres
dev/restore-sample-data.sh <backup folder>
docker compose up -d
```

Then copy three client secrets into `.env`. In the admin console at http://localhost:8080, realm `restaurant`, they are under Clients → the client → Credentials:

| Client | Variable | Used for |
|---|---|---|
| `gateway` | `GATEWAY_KEYCLOAK_CLIENT_SECRET` | Signs the employees in (authorization code flow with PKCE only); the gateway does not start without it |
| `employee-service` | `EMPLOYEE_KEYCLOAK_CLIENT_SECRET` | Creates, renames and deletes the employees' accounts with its service account: the roles `manage-users` and `view-clients` of `realm-management`, and the client scope `kc-admin-api` as Default, which the admin API requires |
| `order-service` | `ORDER_KEYCLOAK_CLIENT_SECRET` | Calls `menu-service` and `supply-service` with its service account, which has their role `computer` |

The secrets stay the same after another restore of the same backup. The backup must be from 2026-12-28 or later: older ones hold the realm without the `gateway` client and with the other two set up differently.

`dev/keycloak-gateway-client.sh` sets up the `gateway` client and the realm's login: the app's callback and logout addresses, the login theme (`dev/keycloak-themes`, mounted by `compose.yaml`) in Polish and English with the username only, the wait after too many wrong passwords, and no "Verify Profile" step, which would ask the employees for the e-mail address their accounts do not have. Run it again when the app's address changes, with `KC_ADMIN_USER` and `KC_ADMIN_PASSWORD` set to a Keycloak admin, and with `FRONTEND_ORIGIN` when the app is not at `http://localhost:4200`. The client keeps its secret.

If the admin console password is lost, create a temporary admin with a password from an environment variable:

```
export KC_TMP_ADMIN_PASSWORD=<new password>
docker compose stop keycloak
docker compose run --rm -e KC_TMP_ADMIN_PASSWORD keycloak bootstrap-admin user --username temp-admin --password:env KC_TMP_ADMIN_PASSWORD --no-prompt
docker compose up -d keycloak
```

Log in as `temp-admin`, give your own admin user a new password, then delete `temp-admin`.

Later starts:

```
docker compose up -d
```

The init scripts create the databases, schemas and roles only on an empty volume. After changing a database user or password in `.env`, recreate the volume with `docker compose down -v` and restore the sample data again.

## Sample data

Sample restaurants, meals, news, employees, orders and the Keycloak realm are kept as a backup outside the repository: a folder with `restaurant.dump` (the six service schemas, including Flyway's history), `keycloak.dump` (Keycloak's database: realms, clients with their secrets, users with their password hashes) and the image folders `images/menu/` and `images/news/`. No part of it is committed; keep it where only you can read it.

Restore it into a fresh volume, before Keycloak and the services start for the first time, in a shell that has loaded `.env` (see above). The script refuses to run when Keycloak is running, or when the service schemas or the `keycloak` database already hold tables. Each schema's tables and Keycloak's tables end up owned by the roles from `.env`, whatever the roles were called where the backup was made, and the images are copied into `IMAGES_PATH` (files already there are kept). A backup made at an older schema version is brought up to date by each service's Flyway on its next start; a backup from an older Keycloak is migrated by Keycloak on its start.

To keep the current state as a new backup, into a new or empty folder:

```
dev/backup-sample-data.sh <backup folder>
```

## Database migrations

- Each service owns one schema in `restaurant` and connects with its own role; it never reads another service's schema.
- Flyway runs at start and keeps its history in the service's schema. Scripts live in the service's `src/main/resources/db/migration`, named `V<n>__<what>.sql`, plain PostgreSQL SQL without schema prefixes. Reference rows the application cannot work without (workstations, units, meal types) are seed migrations; sample data is not. Workstations and units are lists of codes; their texts are rows of the schema's `dictionary` table, one per language, and a new entry needs a text in every language. To add a language: a constant in `Language` (shared module `dictionary`), a migration with its texts in the menu, supply and employee services (Polish is shown until then), and its code in Keycloak (`dev/keycloak-gateway-client.sh` and the login theme's `theme.properties`).
- Hibernate only validates the schema (`ddl-auto: validate`); it never creates or alters anything.
- Names are lower-case `snake_case` and never quoted. Constraints are named `<table>_pk`, `<table>_<column>_fk`, `_uq`, `_ck`, and every foreign key has an index unless another index already starts with its column.
- Moments (`Instant`) are `timestamptz`, wall-clock times `timestamp` or `time`, dates `date`.
- A migration merged to `master` is never edited; a correction is a new script. An entity change and its migration go in the same commit.
- Write migrations as if the tables held data: a new `NOT NULL` column gets a default or a backfill, and nothing is dropped and recreated.

## Start order

1. `docker compose up -d`
2. `eureka` (8761)
3. `gateway` (9000)
4. The services in any order: `order` (9992), `supply` (9993), `menu` (9994), `mail` (9995), `news` (9996), `employee` (9997), `restaurant` (9998)

Each from `restaurantservice/`, in a shell that has loaded `.env`:

```
./mvnw -pl news-service -am spring-boot:run
```

`-am` builds the shared libraries under `shared/` that a service depends on; they have no application of their own and skip `spring-boot:run`. A service starts in its module folder, which is where the default `IMAGES_PATH` (`../../images/`) points to the image folder; each service that stores images keeps them in its own subfolder (`news/`, `menu/`). `PUBLIC_URL` is the address the browser reaches the gateway at; image URLs in responses start with it.

The services run in UTC and decide "today" in the business zone (`app.time.zone`, `Europe/Warsaw`). `spring-boot:run` and the tests start every service's JVM with `-Duser.timezone=UTC` (set once in the root `pom.xml`), the images set `TZ=UTC`; when starting a jar by hand, pass `-Duser.timezone=UTC` as well, and set `IMAGES_PATH` to a full path ending with `/`: the services that store images do not start with the relative default then. The services with the shared time module log a warning at start when their JVM is not in UTC.

## Profiles and logs

The settings of a running system (data source, ports, Keycloak, payments, the image folder) are in each service's `application-server.yaml`. A server starts the services with the profile `server`; the logs are ECS JSON and leave the response bodies out. `application.yaml` makes `dev` the active profile, which takes in `server` and adds what helps while developing: readable log lines with the response bodies and the SQL statements.

`GET /actuator/health` says whether a service is up, without details and without a login. Other Actuator endpoints are not exposed on the service's own port.

Each request, outgoing call and RabbitMQ message gets one log line with its status and duration, its payload masked: wherever they appear, usernames, passwords, secrets and tokens, PESEL numbers, account numbers, salaries, an invoice buyer's NIP and address (the seller's stay visible) and the PayU buyer's IP address; by annotation, the contact data and addresses of customers, guests and employees. Names stay visible. The lines carry a `traceId` shared by the gateway, the calls between services and the RabbitMQ messages, and the Keycloak id of the signed-in user as `userId`.

## API documentation and security

The gateway serves Swagger UI for all services at http://localhost:9000/swagger-ui.html.

Every service except `mail`, `eureka` and the gateway is a Keycloak resource server: it accepts the realm's tokens and reads the roles of its own client (`manager`, `admin`, `waiter`, and `computer` for calls between services). Anything a service does not allow explicitly is refused. The gateway limits the public write endpoints per client: orders 10, reservations 5 and contact messages 3 per 10 minutes, then `429`; starting a login is limited to 30 per 10 minutes.

The gateway is the frontend's backend for the login, so the browser never holds a token:

- `GET /oauth2/authorization/keycloak` opens Keycloak's login page; Keycloak returns to `/login/oauth2/code/keycloak`, and the gateway sends the browser to the app's `/admin`, or to `/login?failed`. The browser reaches both under the app's own address and its `/api` prefix.
- The tokens stay in the gateway's session. The browser gets its id in the cookie `SESSION` (`HttpOnly`, `Secure`, `SameSite=Lax`); the session ends after 30 idle minutes, with a logout, or when Keycloak no longer renews its token. It lives in the gateway's memory, so a restart of the gateway ends it.
- Every request of a session goes on with its access token as `Authorization: Bearer`, renewed shortly before it expires, and without the browser's cookies. The services stay resource servers; the gateway itself allows everything and leaves the roles to them.
- A write with the session cookie needs the value of the cookie `XSRF-TOKEN` in the header `X-XSRF-TOKEN`, otherwise `403`. Requests without a session (customers, PayU) need none.
- `POST /logout` ends the session and answers `204` with Keycloak's logout page in `Location`, which the page then opens.

## Build and test

```
./mvnw -B clean verify
```

Always with `clean`: an incremental build once kept stale classes. The compiler runs with `-Xlint:all`, and the build has no warnings. The workflow `.github/workflows/backend.yml` runs the same build on every push that touches `restaurantservice/`.

The tests need Docker but no other infrastructure and no `.env`: the database tests of each service run against PostgreSQL in Testcontainers with the service's migrations, one container per module, and every table except the seeded ones and Flyway's history is emptied before each test.

## Container images

Every service has the same `Dockerfile`: it takes the jar Maven built in the module's `target/`, unpacks it into Spring Boot's layers (dependencies first, our own code last, so a code change rebuilds only the last layer) and runs it on `eclipse-temurin:25-jre` in UTC as the unprivileged user `1000:1000`. Build the jars first, then an image per service, for example:

```
./mvnw -B clean package -DskipTests
docker buildx build --platform linux/arm64 -t restaurant/news-service:0.0.1 news-service
```

The unpacking runs on the build machine's own platform, so images for `linux/arm64` (the Oracle Cloud target) build on an x86 machine without emulation. Both platforms in one image (`--platform linux/amd64,linux/arm64`) build and stay local with Docker's containerd image store; to publish them, add `--push` and a registry tag. The heap is limited to 75 % of the container's memory through `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=75.0`; set a memory limit per container and override the variable where needed. The services that store images (`news-service`, `menu-service`) need a volume for `IMAGES_PATH` that the user `1000` can write.

## Server

`compose.server.yaml` adds to `compose.yaml` what a server needs: the images of the nine services and the frontend, Keycloak in production mode, memory limits (about 8 GB together), health checks, log rotation, and Caddy as the only way in, which gets and renews the TLS certificates by itself. Only ports 80 and 443 are public; PostgreSQL and Keycloak's own port listen on the server's `127.0.0.1`.

Two DNS names must lead to the server, for example `restaurant.example` for the app and `auth.restaurant.example` for Keycloak's login page. The app's name also serves the API under `/api`. The second name passes only the login of the realm `restaurant`; the admin console is not reachable from outside. The names need not be bought: a free dynamic DNS name and a name below it (`name.duckdns.org` and `auth.name.duckdns.org`) work, certificates included.

First start:

1. Install Docker, open ports 80 and 443, and copy this folder to the server, with `../restaurant-app` next to it when the images are built there.
2. Write `.env` from `.env.example` and fill in its section "Server" too. `COMPOSE_FILE` there makes every `docker compose` command and every script under `dev/` use both files. Create the folder of `IMAGES_PATH` so that the user `1000` can write to it. For real payments also set `PAYPAL_API_URL`, `PAYU_API_URL`, `PAYU_POS_ID` and `PAYU_CLIENT_ID`.
3. Bring the images: build the jars (`./mvnw -B clean package -DskipTests`) and then run `docker compose build` on the server, or push the images from the build machine to a registry (see above).
4. Load the variables (`set -a; . ./.env; set +a`), then `docker compose up -d postgres`, restore a backup (it brings the realm the services need), give the image folders to the services' user (`sudo chown -R 1000:1000 <IMAGES_PATH>`: the restore creates them as the user who runs it), and `docker compose up -d keycloak`.
5. With `KC_ADMIN_USER` and `KC_ADMIN_PASSWORD` set, run `dev/keycloak-gateway-client.sh` for the server's address and then `dev/keycloak-server-admin.sh`, and put the three clients' secrets into `.env`.
6. `docker compose up -d`. The gateway answers `503` for about half a minute, until it knows the services. On a small server the start takes minutes; the health checks wait 5 minutes before a container counts as unhealthy.

Keycloak's admin console opens through an SSH tunnel, at http://localhost:8080 after `ssh -L 8080:localhost:8080 <server>`. After 10 wrong passwords an account waits, a minute at first and up to 15 minutes.

An update: replace the jars or images, then `docker compose up -d --build` (or `pull` and `up -d`). From the development machine, `deploy/update.sh <service>...` does it in one step for the named services (`frontend` is one of them): it builds their jars and `linux/arm64` images, sends the images over SSH, and restarts only those containers, waiting until they are healthy.

```
export DEPLOY_SERVER=<SSH name of the server>
export DEPLOY_FOLDER=/srv/restaurant/restaurantservice
deploy/update.sh menu-service frontend
```

Each run tags its images with the time and makes them `latest`, which the server runs while `IMAGE_TAG` is not set. To go back, give an older tag the name again (`docker tag restaurant/menu-service:<older tag> restaurant/menu-service:latest`) and run `docker compose up -d menu-service`. The script does not copy `compose.server.yaml`, the `Caddyfile` or `.env`: bring a change to those yourself.

`docker compose ps` shows the health of each container. Each service gives its metrics on port 9090 inside the network, for example:

```
docker compose exec menu-service bash -c 'exec 3<>/dev/tcp/localhost/9090; printf "GET /actuator/metrics/jvm.memory.used HTTP/1.0\r\n\r\n" >&3; cat <&3'
```

`deploy/backup.sh <folder> [how many to keep]` writes a dated backup in the format of the sample data, so `dev/restore-sample-data.sh` restores it, and deletes the oldest beyond the number (14 by default). Run it every night, for example with cron:

```
30 3 * * * /srv/restaurant/restaurantservice/deploy/backup.sh /srv/backups
```

A backup on the same machine does not survive the machine: fetch the folder from another one, for example with `rsync -a <server>:/srv/backups/ <local folder>/`. It holds personal data, password hashes and the clients' secrets.
