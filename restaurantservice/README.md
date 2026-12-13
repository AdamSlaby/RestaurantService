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

`compose.yaml` runs MySQL (the six service databases and `keycloakdb`, each with its own user from `.env`) and Keycloak.

First start, with an empty MySQL volume:

```
docker compose up -d mysql
dev/restore-keycloak.sh <mysqldump file>
```

The restore script loads only `keycloakdb` from a full `mysqldump` of the old environment and then starts Keycloak. The realm, its clients, their secrets and the users come from that dump and are never committed. Copy the client secrets of `employee-service` and `order-service` from the Keycloak admin console (http://localhost:8080) into `.env`.

Later starts:

```
docker compose up -d
```

The init script creates the databases and users only on an empty volume. After changing a database user or password in `.env`, recreate the volume with `docker compose down -v` and restore Keycloak again.

## Start order

1. `docker compose up -d`
2. `eureka` (8761)
3. `gateway` (9000)
4. The services in any order: `order` (9992), `supply` (9993), `menu` (9994), `mail` (9995), `news` (9996), `employee` (9997), `restaurant` (9998)

Each from `restaurantservice/`, in a shell that has loaded `.env`:

```
./mvnw -pl news-service spring-boot:run
```

`spring-boot:run` starts a service in its module folder, which is where the default `IMAGES_PATH` (`../../images/`) points to the shared image folder.

## Build and test

```
./mvnw -B verify
```

The tests need Docker (`order-service` starts MySQL in Testcontainers) but no other infrastructure and no `.env`.
