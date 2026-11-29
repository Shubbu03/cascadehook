-- +goose Up
-- Set once a user is added to the product news list, so a user who unsubscribed
-- (or whose contact was deleted in Resend) is never added again.
ALTER TABLE users ADD COLUMN product_news_synced_at timestamptz;

-- +goose Down
ALTER TABLE users DROP COLUMN product_news_synced_at;
