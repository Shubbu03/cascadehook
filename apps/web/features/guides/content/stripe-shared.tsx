import type { Guide } from "../guide-page";

export const stripeTool: Guide["tool"] = {
  href: "/tools/stripe-webhook-signature-verifier",
  label: "Stripe webhook signature verifier",
  pitch: (
    <>
      Paste the <code>Stripe-Signature</code> header, your signing secret and the raw body. The verifier checks each one and tells you whether the body, the secret or the
      timestamp is the problem. It runs in your browser, so nothing you paste is sent anywhere.
    </>
  ),
};
