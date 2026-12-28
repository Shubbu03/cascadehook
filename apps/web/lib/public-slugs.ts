// Middleware needs these to send a real 404, and importing the pages would bundle all their content into it.
// features/marketing/public-slugs.test.ts fails when a list and its pages differ.
const slugs: Record<string, ReadonlySet<string>> = {
  guides: new Set([
    "stripe-no-signatures-found-matching-expected-signature",
    "stripe-webhook-payload-must-be-string-or-buffer",
    "stripe-webhook-signing-secret-mismatch",
    "stripe-webhook-request-body-differs",
    "stripe-timestamp-outside-tolerance-zone",
    "stripe-no-signature-header-value",
    "stripe-subtlecryptoprovider-synchronous-context",
    "standard-webhooks-no-matching-signature-found",
    "standard-webhooks-message-timestamp-too-old",
    "standard-webhooks-missing-required-headers",
    "github-webhook-signature-does-not-match",
    "slack-failed-to-verify-authenticity-signature-mismatch",
    "slack-request-timestamp-stale",
    "shopify-webhook-hmac-validation-failed",
  ]),
  compare: new Set([
    "svix-alternative",
    "hookdeck-alternative",
    "convoy-alternative",
    "hook0-alternative",
    "webhook-admin-alternative",
    "build-webhooks-yourself",
  ]),
};

export const guideSlugs = slugs.guides;
export const compareSlugs = slugs.compare;

export function isMissingPublicPage(pathname: string) {
  const match = /^\/(guides|compare)\/([^/]+)$/.exec(pathname);
  return match !== null && !slugs[match[1]].has(match[2]);
}
