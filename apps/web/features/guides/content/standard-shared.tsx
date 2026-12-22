import type { Guide } from "../guide-page";

export const standardWebhooksTool: Guide["tool"] = {
  href: "/tools/webhook-signature-verifier",
  label: "Standard Webhooks signature verifier",
  pitch: (
    <>
      Paste the three headers, your signing secret and the raw body. The verifier checks each one and tells you whether the body, the secret or the timestamp is the problem.
      It runs in your browser, so nothing you paste is sent anywhere.
    </>
  ),
};
