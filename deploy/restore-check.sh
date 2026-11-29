#!/usr/bin/env bash
# Restores an encrypted backup into a throwaway PostgreSQL container and prints row counts.
# Usage: deploy/restore-check.sh <backup.dump.age> <age-identity-file>
set -euo pipefail
umask 077

die() { printf '%s\n' "$*" >&2; exit 1; }
(( $# == 2 )) || die 'Usage: deploy/restore-check.sh <backup.dump.age> <age-identity-file>'
backup=$1
identity=$2
[[ -f "$backup" ]] || die "No such backup: $backup"
[[ -f "$identity" ]] || die "No such age identity: $identity"
for command in docker age; do
  command -v "$command" >/dev/null || die "Missing command: $command"
done

image=postgres:18.6-alpine3.24
container="cascadehook-restore-check-$$"
work=$(mktemp -d)
pulled=0
docker image inspect "$image" >/dev/null 2>&1 || pulled=1
cleanup() {
  docker rm -f "$container" >/dev/null 2>&1 || true
  (( pulled )) && docker rmi "$image" >/dev/null 2>&1 || true
  rm -rf -- "$work"
}
trap cleanup EXIT

age -d -i "$identity" -o "$work/database.dump" "$backup"
docker run -d --name "$container" -e POSTGRES_PASSWORD=restore-check -e POSTGRES_DB=cascadehook "$image" >/dev/null
for _ in $(seq 1 60); do
  docker exec "$container" pg_isready -U postgres -d cascadehook -h 127.0.0.1 >/dev/null 2>&1 && break
  sleep 1
done
docker exec "$container" pg_isready -U postgres -d cascadehook -h 127.0.0.1 >/dev/null || die 'PostgreSQL did not start.'

# Roles and grants belong to the production cluster, not this check.
docker exec -i "$container" pg_restore --no-owner --no-privileges --exit-on-error -U postgres -d cascadehook < "$work/database.dump"
docker exec "$container" psql -U postgres -d cascadehook -v ON_ERROR_STOP=1 -c "
  SELECT 'organizations' AS table_name, count(*) FROM organizations
  UNION ALL SELECT 'projects', count(*) FROM projects
  UNION ALL SELECT 'endpoints', count(*) FROM endpoints
  UNION ALL SELECT 'events', count(*) FROM events
  UNION ALL SELECT 'deliveries', count(*) FROM deliveries
  UNION ALL SELECT 'delivery_attempts', count(*) FROM delivery_attempts;" \
  -c "SELECT max(version_id) AS schema_version FROM goose_db_version WHERE is_applied;" \
  -c "SELECT max(created_at) AS newest_event FROM events;"
printf 'Restore check passed for %s\n' "$backup"
