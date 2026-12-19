#!/usr/bin/env bash
set -euo pipefail

run_psql() {
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" "$@"
}

run_psql --dbname postgres <<'SQL'
CREATE DATABASE restaurant;
REVOKE ALL ON DATABASE restaurant FROM PUBLIC;
SQL

run_psql --dbname restaurant <<'SQL'
REVOKE ALL ON SCHEMA public FROM PUBLIC;
SQL

create_schema() {
  run_psql --dbname restaurant -v schema="$1" -v role="$2" -v password="$3" <<'SQL'
CREATE ROLE :"role" LOGIN PASSWORD :'password';
GRANT CONNECT ON DATABASE restaurant TO :"role";
CREATE SCHEMA :"schema" AUTHORIZATION :"role";
ALTER ROLE :"role" IN DATABASE restaurant SET search_path = :"schema";
SQL
}

create_schema news "$NEWS_DB_USERNAME" "$NEWS_DB_PASSWORD"
create_schema restaurant "$RESTAURANT_DB_USERNAME" "$RESTAURANT_DB_PASSWORD"
create_schema employee "$EMPLOYEE_DB_USERNAME" "$EMPLOYEE_DB_PASSWORD"
create_schema menu "$MENU_DB_USERNAME" "$MENU_DB_PASSWORD"
create_schema supply "$SUPPLY_DB_USERNAME" "$SUPPLY_DB_PASSWORD"
create_schema orders "$ORDER_DB_USERNAME" "$ORDER_DB_PASSWORD"

run_psql --dbname postgres -v role="$KEYCLOAK_DB_USERNAME" -v password="$KEYCLOAK_DB_PASSWORD" <<'SQL'
CREATE ROLE :"role" LOGIN PASSWORD :'password';
CREATE DATABASE keycloak OWNER :"role";
REVOKE ALL ON DATABASE keycloak FROM PUBLIC;
GRANT CONNECT ON DATABASE keycloak TO :"role";
SQL
