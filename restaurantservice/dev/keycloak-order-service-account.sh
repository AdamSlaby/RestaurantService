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
client=$(kcadm get clients -r restaurant -q clientId=order-service --fields id --format csv --noquotes)
kcadm update "clients/$client" -r restaurant -s publicClient=false -s serviceAccountsEnabled=true \
  -s directAccessGrantsEnabled=false -s standardFlowEnabled=false
for service in menu-service supply-service; do
  kcadm add-roles -r restaurant --uusername service-account-order-service --cclientid "$service" --rolename computer
done
user=$(kcadm get users -r restaurant -q username=computer -q exact=true --fields id --format csv --noquotes)
if [ -n "$user" ]; then
  kcadm delete "users/$user" -r restaurant
fi
echo "order-service now signs in with its own service account; copy its secret from Clients -> order-service -> Credentials into ORDER_KEYCLOAK_CLIENT_SECRET"
