#!/usr/bin/env bash
set -euo pipefail
: "${KC_ADMIN_USER:?set KC_ADMIN_USER to a Keycloak admin user}"
: "${KC_ADMIN_PASSWORD:?set KC_ADMIN_PASSWORD to the password of that user}"
frontend="${FRONTEND_ORIGIN:-http://localhost:4200}"
cd "$(dirname "$0")/.."
kcadm() {
  docker compose exec -T keycloak /opt/keycloak/bin/kcadm.sh "$@"
}
docker compose exec -T -e KC_ADMIN_USER -e KC_ADMIN_PASSWORD keycloak sh -c \
  '/opt/keycloak/bin/kcadm.sh config credentials --server http://localhost:8080 --realm master --user "$KC_ADMIN_USER" --password "$KC_ADMIN_PASSWORD"'
client=$(kcadm get clients -r restaurant -q clientId=gateway --fields id --format csv --noquotes)
if [ -z "$client" ]; then
  client=$(kcadm create clients -r restaurant -s clientId=gateway -i)
fi
kcadm update "clients/$client" -r restaurant -s publicClient=false -s standardFlowEnabled=true \
  -s implicitFlowEnabled=false -s directAccessGrantsEnabled=false -s serviceAccountsEnabled=false \
  -s "redirectUris=[\"$frontend/api/login/oauth2/code/keycloak\"]" -s 'webOrigins=[]' \
  -s 'attributes."pkce.code.challenge.method"=S256' \
  -s "attributes.\"post.logout.redirect.uris\"=$frontend/login"
kcadm update realms/restaurant -s loginTheme=restaurant -s loginWithEmailAllowed=false \
  -s internationalizationEnabled=true -s 'supportedLocales=["pl","en"]' -s defaultLocale=pl
kcadm update realms/restaurant -s bruteForceProtected=true -s permanentLockout=false -s failureFactor=10 \
  -s waitIncrementSeconds=60 -s maxFailureWaitSeconds=900 -s maxDeltaTimeSeconds=43200
actions=$(kcadm get authentication/required-actions -r restaurant --fields alias --format csv --noquotes)
if grep -qx VERIFY_PROFILE <<< "$actions"; then
  kcadm update authentication/required-actions/VERIFY_PROFILE -r restaurant -s enabled=false
fi
echo "employees sign in through the gateway's client for $frontend; copy its secret from Clients -> gateway -> Credentials into GATEWAY_KEYCLOAK_CLIENT_SECRET"
