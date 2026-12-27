#!/usr/bin/env bash
set -euo pipefail
: "${KC_ADMIN_USER:?set KC_ADMIN_USER to a Keycloak admin user}"
: "${KC_ADMIN_PASSWORD:?set KC_ADMIN_PASSWORD to the password of that user}"
cd "$(dirname "$0")/.."
docker compose exec -T -e KC_ADMIN_USER -e KC_ADMIN_PASSWORD keycloak sh -c \
  '/opt/keycloak/bin/kcadm.sh config credentials --server http://localhost:8080 --realm master --user "$KC_ADMIN_USER" --password "$KC_ADMIN_PASSWORD"'
docker compose exec -T keycloak /opt/keycloak/bin/kcadm.sh update realms/master \
  -s 'attributes.frontendUrl=http://localhost:8080' -s bruteForceProtected=true
echo "the admin console now signs in at http://localhost:8080 only: open it through an SSH tunnel"
