#!/usr/bin/env bash
set -euo pipefail

source=${1:?usage: dev/restore-sample-data.sh <backup folder>}
cd "$(dirname "$0")/.."

dump="$source/restaurant.dump"
keycloak_dump="$source/keycloak.dump"
for file in "$dump" "$keycloak_dump"; do
  if [ ! -f "$file" ]; then
    echo "$file not found" >&2
    exit 1
  fi
done
if [ -n "$(docker compose ps --status running --quiet keycloak)" ]; then
  echo "Keycloak is running: stop it with docker compose stop keycloak before restoring" >&2
  exit 1
fi
images=$(cd news-service && realpath -m -- "${IMAGES_PATH:-../../images/}")

tables=$(docker compose exec -T postgres psql --username postgres --dbname restaurant -Atc \
  "select count(*) from pg_tables where schemaname in ('news', 'restaurant', 'employee', 'menu', 'supply', 'orders')")
if [ "$tables" != "0" ]; then
  echo "the service schemas already hold $tables tables: restore only into a fresh database, before the services start" >&2
  exit 1
fi
keycloak_tables=$(docker compose exec -T postgres psql --username postgres --dbname keycloak -Atc \
  "select count(*) from pg_tables where schemaname = 'public'")
if [ "$keycloak_tables" != "0" ]; then
  echo "the keycloak database already holds $keycloak_tables tables: restore only into a fresh database, before Keycloak starts" >&2
  exit 1
fi

restore_schema() {
  docker compose exec -T -e SCHEMA="$1" -e ROLE_VARIABLE="$2" postgres sh -c \
    'pg_restore --username postgres --dbname restaurant --schema "$SCHEMA" --role "$(printenv "$ROLE_VARIABLE")" --no-owner --no-privileges --single-transaction --exit-on-error' \
    < "$dump"
}

restore_schema news NEWS_DB_USERNAME
restore_schema restaurant RESTAURANT_DB_USERNAME
restore_schema employee EMPLOYEE_DB_USERNAME
restore_schema menu MENU_DB_USERNAME
restore_schema supply SUPPLY_DB_USERNAME
restore_schema orders ORDER_DB_USERNAME
docker compose exec -T postgres sh -c \
  'pg_restore --username postgres --dbname keycloak --role "$KEYCLOAK_DB_USERNAME" --no-owner --no-privileges --single-transaction --exit-on-error' \
  < "$keycloak_dump"

for folder in menu news; do
  if [ -d "$source/images/$folder" ]; then
    mkdir -p "$images/$folder"
    for file in "$source/images/$folder"/*; do
      if [ ! -e "$images/$folder/$(basename "$file")" ]; then
        cp -p "$file" "$images/$folder/"
      fi
    done
  fi
done
echo "sample data restored from $source"
