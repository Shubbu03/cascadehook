-- +goose Up
-- First-touch label (for example chatgpt or google) sent when onboarding creates an organization.
-- Keep the list in sync with accounts.AcquisitionSource.
ALTER TABLE organizations ADD COLUMN acquisition_source text CHECK (acquisition_source IN (
 'chatgpt','perplexity','claude','gemini','copilot',
 'google','bing','duckduckgo','brave',
 'x','linkedin','reddit','hackernews','github','producthunt',
 'other'
));

-- +goose Down
ALTER TABLE organizations DROP COLUMN acquisition_source;
