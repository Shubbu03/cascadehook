import { type Guide, type GuideProvider, providers } from "../guide-page";
import { githubSignatureMismatch } from "./github-signature-mismatch";
import { shopifyHmacFailed } from "./shopify-hmac-failed";
import { slackSignatureMismatch } from "./slack-signature-mismatch";
import { slackStaleTimestamp } from "./slack-stale-timestamp";
import { standardMissingHeaders } from "./standard-missing-headers";
import { standardNoMatchingSignature } from "./standard-no-matching-signature";
import { standardTimestampTooOld } from "./standard-timestamp-too-old";
import { stripeBodyDiffers } from "./stripe-body-differs";
import { stripeNoSignatureHeader } from "./stripe-no-signature-header";
import { stripeNoSignaturesFound } from "./stripe-no-signatures-found";
import { stripePayloadStringOrBuffer } from "./stripe-payload-string-or-buffer";
import { stripeSecretMismatch } from "./stripe-secret-mismatch";
import { stripeSubtleCrypto } from "./stripe-subtle-crypto";
import { stripeTimestampTolerance } from "./stripe-timestamp-tolerance";

// Order is the order within each provider's section on /guides. The sitemap and the Markdown index read this list.
// Bump a guide's `updated` when its content changes.
export const guides: Guide[] = [
  stripeNoSignaturesFound,
  stripePayloadStringOrBuffer,
  stripeSecretMismatch,
  stripeBodyDiffers,
  stripeTimestampTolerance,
  stripeNoSignatureHeader,
  stripeSubtleCrypto,
  standardNoMatchingSignature,
  standardTimestampTooOld,
  standardMissingHeaders,
  githubSignatureMismatch,
  slackSignatureMismatch,
  slackStaleTimestamp,
  shopifyHmacFailed,
];

export const guideGroups = (Object.keys(providers) as GuideProvider[]).map((id) => ({
  id,
  ...providers[id],
  guides: guides.filter((guide) => guide.provider === id),
}));

export const guidesIndexUpdated = "2026-12-22";

export function findGuide(slug: string) {
  return guides.find((guide) => guide.slug === slug);
}

export function relatedGuides(guide: Guide) {
  return guide.related.map((slug) => findGuide(slug)).filter((item): item is Guide => item !== undefined);
}
