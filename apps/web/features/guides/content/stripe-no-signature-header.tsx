import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { stripeTool } from "./stripe-shared";

export const stripeNoSignatureHeader: Guide = {
  slug: "stripe-no-signature-header-value",
  provider: "stripe",
  title: "Stripe: “No stripe-signature header value was provided”",
  shortTitle: "No stripe-signature header value was provided",
  metaTitle: "Fix Stripe “No stripe-signature header value was provided”",
  description:
    "Why Stripe webhook verification says “No stripe-signature header value was provided” or “Unable to extract timestamp and signatures from header”: header name casing, swapped arguments, test requests, and proxies.",
  updated: "2026-12-18",
  libraries: "stripe-node, stripe-python, stripe-go",
  messages: [
    { source: "Node.js (stripe)", text: "StripeSignatureVerificationError: No stripe-signature header value was provided." },
    { source: "Python (stripe)", text: "SignatureVerificationError: No Stripe-Signature header value was provided. Read it from the incoming request's headers and pass it in; …" },
    { source: "Go (stripe-go)", text: "webhook has no Stripe-Signature header" },
    { source: "Related: Node.js and Python", text: "Unable to extract timestamp and signatures from header" },
    { source: "Related: Go", text: "webhook has invalid Stripe-Signature header" },
  ],
  answer: (
    <>
      <p>
        The value you passed as the signature header was empty, <code>undefined</code> or <code>None</code>. Most often the request did carry the header and your code read it
        under a name that doesn&apos;t match. Less often the request really had no header, because Stripe didn&apos;t send it.
      </p>
      <p>
        “Unable to extract timestamp and signatures from header” is the sibling error: a value arrived, but it doesn&apos;t look like <code>t=…,v1=…</code>.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. The header name&apos;s case doesn&apos;t match</h2>
      <p>
        Stripe sends <code>Stripe-Signature</code>, but how you read it depends on the framework. Node lowercases every incoming header name, so{" "}
        <code>req.headers[&quot;Stripe-Signature&quot;]</code> is always <code>undefined</code>.
      </p>
      <CodeBlock>{String.raw`// Node, Express, Next.js Pages Router: plain object, lowercase keys
req.headers["stripe-signature"]
req.get("Stripe-Signature")             // Express: case-insensitive

// Fetch API (Next.js App Router, Workers, Deno, Bun): case-insensitive
request.headers.get("stripe-signature")

// AWS Lambda: HTTP APIs lowercase header names; REST APIs keep them as sent
event.headers["stripe-signature"] ?? event.headers["Stripe-Signature"]`}</CodeBlock>
      <CodeBlock>{String.raw`# Django
request.headers.get("Stripe-Signature")       # case-insensitive
request.META.get("HTTP_STRIPE_SIGNATURE")     # the WSGI name

# Flask and FastAPI: case-insensitive
request.headers.get("Stripe-Signature")`}</CodeBlock>

      <h2>2. The arguments are in the wrong order</h2>
      <p>
        Every library takes the body, then the header, then the secret: <code>constructEvent(body, signature, secret)</code>,{" "}
        <code>construct_event(payload, sig_header, secret)</code> and <code>webhook.ConstructEvent(payload, header, secret)</code>. Swap the last two and the library tries to
        parse your <code>whsec_</code> secret as a header, which produces “Unable to extract timestamp and signatures from header”.
      </p>

      <h2>3. The request didn&apos;t come from Stripe</h2>
      <p>
        A request you send yourself with curl or Postman, a health check, or a bot that found your endpoint has no <code>Stripe-Signature</code> header. Rejecting it is correct:
        return a 400 and move on. To test the real thing, run <code>stripe listen --forward-to localhost:3000/your/route</code> and then{" "}
        <code>stripe trigger payment_intent.succeeded</code>.
      </p>

      <h2>4. Something in front of your app dropped the header</h2>
      <p>
        Some proxies, load balancers and API gateways forward only an allowlist of headers. To check what actually arrives, point a test-mode destination at a URL from the free{" "}
        <Link href="/tools/webhook-tester">webhook tester</Link>, trigger an event, and compare its headers with what your app logs (log header names, not values).
      </p>

      <h2>5. Only part of the header was passed</h2>
      <p>
        If you get “No signatures found with expected scheme”, the value has a timestamp but no <code>v1</code> entry. That happens when code splits the header on commas and
        passes a single piece. Pass the whole header string; the library parses it.
      </p>
    </>
  ),
  tool: stripeTool,
  related: [
    "stripe-no-signatures-found-matching-expected-signature",
    "stripe-webhook-payload-must-be-string-or-buffer",
    "stripe-timestamp-outside-tolerance-zone",
  ],
};
