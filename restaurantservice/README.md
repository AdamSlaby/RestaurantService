# Restaurant service backend

Nine Spring Boot services behind a Spring Cloud Gateway, registered in Eureka, secured by Keycloak.

## Requirements

- The Java version in `.sdkmanrc` (`sdk env` switches to it)
- Docker with Compose
- A RabbitMQ broker (a CloudAMQP instance) for `mail`, `restaurant` and `order`

## Configuration

Every secret and every value that differs per machine comes from environment variables. `.env.example` lists them; copy it to `.env` (git-ignored) and fill it in. A commented line has a default that works locally: leave it commented unless the value differs, because an empty value replaces the default.

Compose reads `.env` by itself. The services only see real environment variables, so load the file into the shell that starts them:

```
set -a; . ./.env; set +a
```

## Local infrastructure

`compose.yaml` runs PostgreSQL 18 and Keycloak 26. PostgreSQL holds one database `restaurant` with a schema per service (`news`, `restaurant`, `employee`, `menu`, `supply`, `orders`), each owned by that service's role (`*_DB_USERNAME`, `*_DB_PASSWORD`), which can reach no other schema; and a database `keycloak` for Keycloak, owned by the role in `KEYCLOAK_DB_USERNAME`. The superuser's password is `POSTGRES_PASSWORD`; `POSTGRES_PORT` (default 5432) is the local port.

First start, with an empty volume: restore the sample data (see below) before Keycloak and the services start. The backup holds Keycloak's database too, with the realm, its clients, their secrets and the users.

```
docker compose up -d postgres
dev/restore-sample-data.sh <backup folder>
docker compose up -d
```

Once after the first restore, in the Keycloak admin console (http://localhost:8080):

1. `employee-service` creates, renames and deletes the employees' Keycloak accounts with its own service account (client credentials). Run `dev/keycloak-employee-service-account.sh` once with `KC_ADMIN_USER` and `KC_ADMIN_PASSWORD` set to a Keycloak admin (for example the temporary admin below): it switches on the service account of the `employee-service` client, adds the client scope `kc-admin-api` to the client as Default (since Keycloak 26 the admin API accepts only tokens with this scope's audience) and gives the service account the roles `manage-users` and `view-clients` of `realm-management`. The realm user `admin` is no longer used by the services; the script leaves it alone.
2. Copy the client secret of `employee-service` into `EMPLOYEE_KEYCLOAK_CLIENT_SECRET`.
3. `order-service` signs in to `menu-service` and `supply-service` with its own service account (client credentials). Run `dev/keycloak-order-service-account.sh` once with `KC_ADMIN_USER` and `KC_ADMIN_PASSWORD` set to a Keycloak admin (for example the temporary admin below): it makes the `order-service` client confidential with a service account, gives that account the `computer` role of `menu-service` and `supply-service`, switches off the client's password and browser logins and deletes the user `computer`, which nothing uses any more. Then copy the secret from Clients → `order-service` → Credentials into `ORDER_KEYCLOAK_CLIENT_SECRET`.

A backup taken afterwards keeps the client scope and both service accounts, so a later restore from it needs only the two secrets of steps 2 and 3.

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
- Flyway runs at start and keeps its history in the service's schema. Scripts live in the service's `src/main/resources/db/migration`, named `V<n>__<what>.sql`, plain PostgreSQL SQL without schema prefixes. Reference rows the application cannot work without (workstations, units, meal types) are seed migrations; sample data is not.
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

The services run in UTC and decide "today" in the business zone (`app.time.zone`, `Europe/Warsaw`). `spring-boot:run` and the tests start the JVM with `-Duser.timezone=UTC` in the services that use the shared time module; when starting a jar by hand, pass `-Duser.timezone=UTC` as well. A service that is not in UTC logs a warning at start.

## Build and test

```
./mvnw -B verify
```

The tests need Docker but no other infrastructure and no `.env`: the database tests of each service run against PostgreSQL in Testcontainers with the service's migrations, one container per module, and every table except the seeded ones and Flyway's history is emptied before each test.

## Container images

Every service has the same `Dockerfile`: it takes the jar Maven built in the module's `target/`, unpacks it into Spring Boot's layers (dependencies first, our own code last, so a code change rebuilds only the last layer) and runs it on `eclipse-temurin:25-jre` in UTC as the unprivileged user `1000:1000`. Build the jars first, then an image per service, for example:

```
./mvnw -B clean package -DskipTests
docker buildx build --platform linux/arm64 -t restaurant/news-service:0.0.1 news-service
```

The unpacking runs on the build machine's own platform, so images for `linux/arm64` (the Oracle Cloud target) build on an x86 machine without emulation. Both platforms in one image (`--platform linux/amd64,linux/arm64`) build and stay local with Docker's containerd image store; to publish them, add `--push` and a registry tag. The heap is limited to 75 % of the container's memory through `JAVA_TOOL_OPTIONS=-XX:MaxRAMPercentage=75.0`; set a memory limit per container and override the variable where needed. The services that store images (`news-service`, `menu-service`) need a volume for `IMAGES_PATH` that the user `1000` can write.
