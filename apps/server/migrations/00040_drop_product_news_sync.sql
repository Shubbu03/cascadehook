-- +goose Up
-- Product news email was withdrawn before any contact was synced.
ALTER TABLE users DROP COLUMN IF EXISTS product_news_synced_at;

-- +goose Down
ALTER TABLE users ADD COLUMN product_news_synced_at timestamptz;
