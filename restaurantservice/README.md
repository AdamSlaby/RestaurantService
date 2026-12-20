# Restaurant service backend

Nine Spring Boot services behind a Spring Cloud Gateway, registered in Eureka, secured by Keycloak.

## Requirements

- The Java version in `.sdkmanrc` (`sdk env` switches to it)
- Docker with Compose
- A RabbitMQ broker (a CloudAMQP instance) for `mail`, `restaurant` and `order`

## Configuration

Every secret and every value that differs per machine comes from environment variables. `.env.example` lists them; copy it to `.env` (git-ignored) and fill it in. A commented line has a default that works locally: leave it commented unless the value differs, because an empty value replaces the default.

Avoid single quotes in the database passwords: the MySQL init script puts them into SQL.

Compose reads `.env` by itself. The services only see real environment variables, so load the file into the shell that starts them:

```
set -a; . ./.env; set +a
```

## Local infrastructure

`compose.yaml` runs MySQL (the six service databases and `keycloakdb`, each with its own user from `.env`) and Keycloak 26. It also runs PostgreSQL 18, which replaces MySQL service by service during the move to PostgreSQL: one database `restaurant` with a schema per service (`news`, `restaurant`, `employee`, `menu`, `supply`, `orders`), each owned by that service's role (the same `*_DB_USERNAME` and `*_DB_PASSWORD` as for MySQL), which can reach no other schema; and a database `keycloak` for Keycloak, owned by the role in `KEYCLOAK_DB_USERNAME`. The superuser's password is `POSTGRES_PASSWORD`; `POSTGRES_PORT` (default 5432) is the local port.

First start, with an empty MySQL volume:

```
docker compose up -d mysql
dev/restore-keycloak.sh <mysqldump file>
```

The restore script replaces `keycloakdb` with the one from a full `mysqldump` of the old environment (Keycloak 18) and then starts Keycloak, which migrates the database to its own version on that start. The realm, its clients, their secrets and the users come from that dump and are never committed.

Once after the restore, in the Keycloak admin console (http://localhost:8080):

1. Clients → `employee-service` → Client scopes → Add client scope → `kc-admin-api`, as Default. Since Keycloak 26 the admin API accepts only tokens with this scope's audience, and `employee-service` reads users and roles through it.
2. Copy the client secret of `employee-service` into `EMPLOYEE_KEYCLOAK_CLIENT_SECRET`. `order-service` is a public client and has no secret: Keycloak ignores the value it sends, but `ORDER_KEYCLOAK_CLIENT_SECRET` must not be empty, so put any placeholder there (for example `none`).
3. If the passwords of the realm users `admin` and `computer` (the ones in `EMPLOYEE_KEYCLOAK_USERNAME` and `ORDER_KEYCLOAK_USERNAME`) are unknown, set new ones and put them into `.env`.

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

The init scripts create the databases, schemas and users only on an empty volume. After changing a database user or password in `.env`, recreate the volumes with `docker compose down -v` and restore Keycloak again.

## Sample data

Sample restaurants, meals, news, employees and orders are kept as a backup outside the repository: a folder with `restaurant.dump` (the six service schemas, including Flyway's history) and the image folders `images/menu/` and `images/news/`. No row of it is committed.

Restore it into a fresh PostgreSQL volume, before the services start for the first time, in a shell that has loaded `.env`:

```
docker compose up -d postgres
dev/restore-sample-data.sh <backup folder>
```

The script refuses to run when the service schemas already hold tables. Each schema's tables end up owned by that service's role from `.env`, whatever the role was called where the backup was made, and the images are copied into `IMAGES_PATH` (files already there are kept). A backup made at an older schema version is brought up to date by each service's Flyway on its next start.

To keep the current state as a new backup, into a new or empty folder:

```
dev/backup-sample-data.sh <backup folder>
```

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

The tests need Docker (`order-service` starts MySQL in Testcontainers) but no other infrastructure and no `.env`.
