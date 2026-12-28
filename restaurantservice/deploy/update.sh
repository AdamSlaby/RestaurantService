#!/usr/bin/env bash
set -euo pipefail

: "${DEPLOY_SERVER:?set DEPLOY_SERVER to the SSH name of the server}"
: "${DEPLOY_FOLDER:?set DEPLOY_FOLDER to the folder of restaurantservice on the server}"
if [ $# -eq 0 ]; then
  echo "usage: deploy/update.sh <service>..., for example deploy/update.sh menu-service frontend" >&2
  exit 1
fi
cd "$(dirname "$0")/.."

tag=$(date -u +%Y-%m-%dT%H%M%SZ)
modules=()
images=()
for service in "$@"; do
  if [ "$service" != frontend ]; then
    if [ ! -f "$service/Dockerfile" ]; then
      echo "$service is neither frontend nor a service with a Dockerfile" >&2
      exit 1
    fi
    modules+=("$service")
  fi
  images+=("restaurant/$service:$tag")
done

if [ ${#modules[@]} -gt 0 ]; then
  ./mvnw -B clean package -DskipTests -am -pl "$(IFS=,; echo "${modules[*]}")"
fi
for service in "$@"; do
  context=$service
  if [ "$service" = frontend ]; then
    context=../restaurant-app
  fi
  docker buildx build --platform linux/arm64 --load -t "restaurant/$service:$tag" "$context"
done

docker save "${images[@]}" | gzip | ssh "$DEPLOY_SERVER" 'gunzip | docker load'

ssh "$DEPLOY_SERVER" "bash -s -- $(printf '%q ' "$DEPLOY_FOLDER" "$tag" "$@")" <<'REMOTE'
set -euo pipefail
cd "$1"
tag=$2
shift 2
for service in "$@"; do
  docker tag "restaurant/$service:$tag" "restaurant/$service:latest"
done
docker compose up -d --no-build --wait --wait-timeout 420 "$@"
docker compose ps "$@"
REMOTE
echo "$* now run version $tag"
