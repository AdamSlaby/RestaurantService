#!/usr/bin/env bash
set -euo pipefail

dump=${1:?usage: dev/restore-keycloak.sh <mysqldump file>}
cd "$(dirname "$0")/.."

docker compose stop keycloak
awk '
  NR == 1 { print "DROP DATABASE IF EXISTS `keycloakdb`;" }
  !started && /^CREATE DATABASE/ { started = 1 }
  !started { print; next }
  /^CREATE DATABASE/ { keycloak = ($0 ~ /`keycloakdb`/) }
  keycloak { print }
' "$dump" | docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot'
docker compose up -d keycloak
