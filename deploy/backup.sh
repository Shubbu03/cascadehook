#!/usr/bin/env bash
# Daily encrypted database backup to Cloudflare R2, run by cascadehook-backup.service.
set -euo pipefail
umask 077

die() { printf '%s\n' "$*" >&2; exit 1; }
for name in R2_ACCOUNT_ID R2_BUCKET R2_ACCESS_KEY_ID R2_SECRET_ACCESS_KEY BACKUP_AGE_RECIPIENT; do
  [[ -n "${!name:-}" ]] || die "Missing $name in /etc/cascadehook/backup.env."
done
[[ "$R2_ACCOUNT_ID" =~ ^[a-f0-9]{32}$ ]] || die 'R2_ACCOUNT_ID must be the 32-character account ID.'
[[ "$R2_BUCKET" =~ ^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$ ]] || die 'R2_BUCKET is not a valid bucket name.'
[[ "$BACKUP_AGE_RECIPIENT" == age1* ]] || die 'BACKUP_AGE_RECIPIENT must be an age public key (age1...).'
for command in docker age curl sha256sum flock; do
  command -v "$command" >/dev/null || die "Missing VM command: $command"
done

root=/opt/cascadehook
# Shared with deploys, which pause the database for migrations; wait for one to finish.
exec 9>"$root/.backend-deploy.lock"
flock -w 1200 9 || die 'A backend deployment held the lock for 20 minutes; no backup was taken.'

work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
compose=(docker compose --project-name cascadehook --env-file "$root/deploy/.env" -f "$root/deploy/compose.yaml")

# pg_dump reads one consistent snapshot, so the API and worker keep running.
timeout -k 5s 600s "${compose[@]}" exec -T --interactive=false -e PGCONNECT_TIMEOUT=10 postgres \
  nice -n 10 pg_dump -w --lock-wait-timeout=30s -U postgres -d cascadehook -Fc </dev/null > "$work/database.dump"
[[ -s "$work/database.dump" ]] || die 'The database backup is empty.'
timeout -k 5s 120s "${compose[@]}" exec -T postgres pg_restore --list < "$work/database.dump" > /dev/null || die 'The database backup is not a readable archive.'

age -r "$BACKUP_AGE_RECIPIENT" -o "$work/database.dump.age" "$work/database.dump"
rm -f -- "$work/database.dump"

stamp=$(date -u +%Y%m%dT%H%M%SZ)
key="daily/${stamp:0:4}/${stamp:4:2}/cascadehook-$stamp.dump.age"
digest=$(sha256sum "$work/database.dump.age" | cut -d' ' -f1)
# Credentials go through stdin so they never appear in the process list.
printf 'user = "%s:%s"\n' "$R2_ACCESS_KEY_ID" "$R2_SECRET_ACCESS_KEY" | curl --config - \
  --fail --silent --show-error --connect-timeout 10 --max-time 600 --retry 3 --retry-all-errors \
  --aws-sigv4 'aws:amz:auto:s3' \
  -H "x-amz-content-sha256: $digest" -H 'Content-Type: application/octet-stream' \
  --upload-file "$work/database.dump.age" \
  "https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com/$R2_BUCKET/$key"
printf 'Uploaded %s (%s bytes)\n' "$key" "$(stat -c %s "$work/database.dump.age")"

if [[ -n "${BACKUP_HEARTBEAT_URL:-}" ]]; then
  curl --fail --silent --show-error --max-time 10 --retry 3 "$BACKUP_HEARTBEAT_URL" > /dev/null || printf '%s\n' 'Heartbeat ping failed.' >&2
fi
