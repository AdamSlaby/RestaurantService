#!/usr/bin/env bash
set -euo pipefail

target=${1:?usage: dev/backup-sample-data.sh <empty or new folder>}
cd "$(dirname "$0")/.."

if [ -e "$target" ] && [ -n "$(ls -A "$target")" ]; then
  echo "$target is not empty" >&2
  exit 1
fi
images=$(cd news-service && realpath -m -- "${IMAGES_PATH:-../../images/}")

umask 077
mkdir -p "$target/images"
docker compose exec -T postgres pg_dump --username postgres --dbname restaurant --format custom \
  --schema news --schema restaurant --schema employee --schema menu --schema supply --schema orders \
  --no-owner --no-privileges > "$target/restaurant.dump"
docker compose exec -T postgres pg_dump --username postgres --dbname keycloak --format custom \
  --no-owner --no-privileges > "$target/keycloak.dump"
for folder in menu news; do
  if [ -d "$images/$folder" ]; then
    cp -a "$images/$folder" "$target/images/"
  fi
done
echo "backup written to $target"
