#!/usr/bin/env bash
set -euo pipefail

target=${1:?usage: deploy/backup.sh <folder of the backups> [how many to keep, 14 by default]}
keep=${2:-14}
target=$(realpath -m -- "$target")
cd "$(dirname "$0")/.."

if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

unfinished="$target/unfinished"
rm -rf -- "$unfinished"
dev/backup-sample-data.sh "$unfinished"
mv -- "$unfinished" "$target/backup-$(date -u +%Y-%m-%dT%H%M%SZ)"

find "$target" -mindepth 1 -maxdepth 1 -type d -name 'backup-*' | sort | head -n "-$keep" | while read -r old; do
  rm -rf -- "$old"
done
echo "$(find "$target" -mindepth 1 -maxdepth 1 -type d -name 'backup-*' | wc -l) backups in $target"
