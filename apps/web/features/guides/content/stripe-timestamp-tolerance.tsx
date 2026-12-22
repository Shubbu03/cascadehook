import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { stripeTool } from "./stripe-shared";

export const stripeTimestampTolerance: Guide = {
  slug: "stripe-timestamp-outside-tolerance-zone",
  provider: "stripe",
  title: "Stripe: “Timestamp outside the tolerance zone”",
  shortTitle: "Timestamp outside the tolerance zone",
  metaTitle: "Fix Stripe Webhook “Timestamp outside the tolerance zone”",
  description:
    "Stripe rejects webhooks signed more than 5 minutes before your server's clock says now. The four causes of “Timestamp outside the tolerance zone” (replays, queued verification, clock drift, test fixtures) and how to fix each.",
  updated: "2026-12-18",
  libraries: "stripe-node, stripe-python, stripe-go",
  messages: [
    { source: "Node.js (stripe)", text: "StripeSignatureVerificationError: Timestamp outside the tolerance zone" },
    { source: "Python (stripe)", text: "SignatureVerificationError: Timestamp outside the tolerance zone (<timestamp>)" },
    { source: "Go (stripe-go)", text: "timestamp wasn't within tolerance" },
  ],
  answer: (
    <>
      <p>
        The signature may well be valid. The problem is its age: the <code>t=</code> value in <code>Stripe-Signature</code> is more than 300 seconds before your server&apos;s
        current time, and Stripe&apos;s libraries reject old signatures so a captured request can&apos;t be replayed later.
      </p>
      <p>
        Stripe signs every attempt fresh, retries included. So a stale timestamp means you&apos;re verifying a request long after it was sent, or your server&apos;s clock is wrong.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. You replayed a captured request</h2>
      <p>
        Re-sending a saved request from Postman, curl or a log keeps its original header, and after five minutes that header is too old. Ask Stripe to send it again instead:
        click <strong>Resend</strong> on the event in the Dashboard, or run <code>stripe events resend evt_…</code>. Both produce a new signature with a current timestamp.
      </p>

      <h2>2. You verify after a queue or a delay</h2>
      <p>
        If your handler stores the raw request and a background worker verifies it minutes later, the check fails whenever the queue backs up. Verify the signature in the
        HTTP handler, as soon as the request arrives, then enqueue the event. Return a 2xx quickly; slow handlers also make Stripe time out and retry.
      </p>

      <h2>3. Your server&apos;s clock has drifted</h2>
      <p>
        The library compares <code>t</code> with your machine&apos;s clock, so a clock that&apos;s several minutes off rejects every webhook. Compare <code>date -u</code> on the server
        with a trusted clock. On Linux, <code>timedatectl status</code> shows whether NTP sync is active; turn it on with <code>timedatectl set-ntp true</code> or run chrony. Local
        virtual machines and containers can drift after the host sleeps, which is why this often shows up in development first.
      </p>

      <h2>4. Your tests use a fixed header</h2>
      <p>A fixture with a hard-coded <code>Stripe-Signature</code> passes on the day you write it and fails five minutes later. Generate the header when the test runs:</p>
      <CodeBlock>{String.raw`// Node
const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
const event = stripe.webhooks.constructEvent(payload, header, secret);`}</CodeBlock>
      <CodeBlock>{String.raw`# Python
header = stripe.WebhookSignature.generate_signature_header(payload, secret)
event = stripe.Webhook.construct_event(payload, header, secret)`}</CodeBlock>
      <CodeBlock>{String.raw`// Go
signed := webhook.GenerateTestSignedPayload(&webhook.UnsignedPayload{Payload: payload, Secret: secret})
event, err := webhook.ConstructEvent(signed.Payload, signed.Header, signed.Secret)`}</CodeBlock>

      <h2>Should you raise the tolerance?</h2>
      <p>
        Each library accepts a custom tolerance: the fourth argument to <code>constructEvent</code> in Node (in seconds), the <code>tolerance</code> argument in Python, and{" "}
        <code>webhook.ConstructEventWithTolerance</code> in Go. Raising it hides the cause rather than fixing it, and a longer window gives anyone holding a captured request more
        time to replay it. Fix the clock or the queue instead, and keep your event handling idempotent, since Stripe can deliver the same event more than once.
      </p>
    </>
  ),
  tool: stripeTool,
  related: [
    "stripe-no-signatures-found-matching-expected-signature",
    "stripe-webhook-signing-secret-mismatch",
    "stripe-no-signature-header-value",
  ],
};
