import type { Guide } from "../guide-page";
import { stripeBodyDiffers } from "./stripe-body-differs";
import { stripeNoSignatureHeader } from "./stripe-no-signature-header";
import { stripeNoSignaturesFound } from "./stripe-no-signatures-found";
import { stripePayloadStringOrBuffer } from "./stripe-payload-string-or-buffer";
import { stripeSecretMismatch } from "./stripe-secret-mismatch";
import { stripeSubtleCrypto } from "./stripe-subtle-crypto";
import { stripeTimestampTolerance } from "./stripe-timestamp-tolerance";

// Order is the order on /guides. The sitemap and the Markdown index read this list.
// Bump a guide's `updated` when its content changes.
export const guides: Guide[] = [
  stripeNoSignaturesFound,
  stripePayloadStringOrBuffer,
  stripeSecretMismatch,
  stripeBodyDiffers,
  stripeTimestampTolerance,
  stripeNoSignatureHeader,
  stripeSubtleCrypto,
];

export const guidesIndexUpdated = "2026-12-18";

export function findGuide(slug: string) {
  return guides.find((guide) => guide.slug === slug);
}

export function relatedGuides(guide: Guide) {
  return guide.related.map((slug) => findGuide(slug)).filter((item): item is Guide => item !== undefined);
}
