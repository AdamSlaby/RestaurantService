#!/usr/bin/env bash
set -euo pipefail
: "${KC_ADMIN_USER:?set KC_ADMIN_USER to a Keycloak admin user}"
: "${KC_ADMIN_PASSWORD:?set KC_ADMIN_PASSWORD to the password of that user}"
cd "$(dirname "$0")/.."
kcadm() {
  docker compose exec -T keycloak /opt/keycloak/bin/kcadm.sh "$@"
}
docker compose exec -T -e KC_ADMIN_USER -e KC_ADMIN_PASSWORD keycloak sh -c \
  '/opt/keycloak/bin/kcadm.sh config credentials --server http://localhost:8080 --realm master --user "$KC_ADMIN_USER" --password "$KC_ADMIN_PASSWORD"'
client=$(kcadm get clients -r restaurant -q clientId=employee-service --fields id --format csv --noquotes)
scope=$(kcadm get client-scopes -r restaurant --fields id,name --format csv --noquotes | awk -F, '$2 == "kc-admin-api" { print $1 }')
if [ -z "$scope" ]; then
  echo "the realm has no client scope kc-admin-api" >&2
  exit 1
fi
kcadm update "clients/$client" -r restaurant -s serviceAccountsEnabled=true \
  -s directAccessGrantsEnabled=false -s standardFlowEnabled=false
kcadm update "clients/$client/default-client-scopes/$scope" -r restaurant -n
kcadm add-roles -r restaurant --uusername service-account-employee-service --cclientid realm-management \
  --rolename manage-users --rolename view-clients
echo "employee-service now manages accounts with its own service account; EMPLOYEE_KEYCLOAK_USERNAME and EMPLOYEE_KEYCLOAK_PASSWORD are no longer used"
