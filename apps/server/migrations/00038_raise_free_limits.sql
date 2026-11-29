-- +goose Up
-- Free organizations still on the old defaults move to the new ones; operator overrides are left alone.
ALTER TABLE organizations ALTER COLUMN max_endpoints_per_project SET DEFAULT 10;
ALTER TABLE organizations ALTER COLUMN max_monthly_events SET DEFAULT 10000;
ALTER TABLE organizations ALTER COLUMN max_monthly_deliveries SET DEFAULT 10000;
UPDATE organizations SET
 max_endpoints_per_project = CASE WHEN max_endpoints_per_project = 3 THEN 10 ELSE max_endpoints_per_project END,
 max_monthly_events = CASE WHEN max_monthly_events = 5000 THEN 10000 ELSE max_monthly_events END,
 max_monthly_deliveries = CASE WHEN max_monthly_deliveries = 5000 THEN 10000 ELSE max_monthly_deliveries END,
 quota_version = quota_version + 1, updated_at = clock_timestamp()
 WHERE billing_plan = 'free' AND (max_endpoints_per_project = 3 OR max_monthly_events = 5000 OR max_monthly_deliveries = 5000);
CREATE OR REPLACE VIEW organization_entitlements AS
 SELECT id,quota_version,deletion_requested_at,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 'free' ELSE billing_plan END AS plan,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 1 ELSE max_projects END AS max_projects,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 1 ELSE max_members END AS max_members,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 10 ELSE max_endpoints_per_project END AS max_endpoints_per_project,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 5 ELSE max_keys_per_project END AS max_keys_per_project,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 10000::bigint ELSE max_monthly_events END AS max_monthly_events,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 10000::bigint ELSE max_monthly_deliveries END AS max_monthly_deliveries,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 104857600::bigint ELSE max_payload_bytes_per_project END AS max_payload_bytes_per_project,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 7 ELSE history_retention_days END AS retention_days
 FROM organizations;

-- +goose Down
CREATE OR REPLACE VIEW organization_entitlements AS
 SELECT id,quota_version,deletion_requested_at,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 'free' ELSE billing_plan END AS plan,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 1 ELSE max_projects END AS max_projects,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 1 ELSE max_members END AS max_members,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 3 ELSE max_endpoints_per_project END AS max_endpoints_per_project,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 5 ELSE max_keys_per_project END AS max_keys_per_project,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 5000::bigint ELSE max_monthly_events END AS max_monthly_events,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 5000::bigint ELSE max_monthly_deliveries END AS max_monthly_deliveries,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 104857600::bigint ELSE max_payload_bytes_per_project END AS max_payload_bytes_per_project,
 CASE WHEN billing_plan IN ('starter','growth') AND (billing_access_until IS NULL OR billing_access_until <= clock_timestamp()) THEN 7 ELSE history_retention_days END AS retention_days
 FROM organizations;
UPDATE organizations SET
 max_endpoints_per_project = CASE WHEN max_endpoints_per_project = 10 THEN 3 ELSE max_endpoints_per_project END,
 max_monthly_events = CASE WHEN max_monthly_events = 10000 THEN 5000 ELSE max_monthly_events END,
 max_monthly_deliveries = CASE WHEN max_monthly_deliveries = 10000 THEN 5000 ELSE max_monthly_deliveries END,
 quota_version = quota_version + 1, updated_at = clock_timestamp()
 WHERE billing_plan = 'free' AND (max_endpoints_per_project = 10 OR max_monthly_events = 10000 OR max_monthly_deliveries = 10000);
ALTER TABLE organizations ALTER COLUMN max_endpoints_per_project SET DEFAULT 3;
ALTER TABLE organizations ALTER COLUMN max_monthly_events SET DEFAULT 5000;
ALTER TABLE organizations ALTER COLUMN max_monthly_deliveries SET DEFAULT 5000;
