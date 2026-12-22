import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";

export const standardMissingHeaders: Guide = {
  slug: "standard-webhooks-missing-required-headers",
  provider: "standard-webhooks",
  title: "Svix and Standard Webhooks: “Missing required headers”",
  shortTitle: "Missing required headers",
  metaTitle: "Fix “Missing required headers” (Svix, Standard Webhooks, Clerk)",
  description:
    "Why Svix and Standard Webhooks verification says “Missing required headers” when the request has them: passing a Headers object, svix- vs webhook- names, stripped headers, and test requests with no signature.",
  updated: "2026-12-22",
  libraries: "svix, standardwebhooks and @clerk/backend",
  messages: [
    { source: "Node.js and Python (svix, standardwebhooks)", text: "WebhookVerificationError: Missing required headers" },
    { source: "Go (svix)", text: "missing required headers" },
    { source: "Clerk (@clerk/backend)", text: "Missing required webhook headers: svix-id, svix-timestamp, svix-signature" },
  ],
  answer: (
    <>
      <p>
        The library needs three headers: an ID, a timestamp and a signature. At least one was missing or empty in the object you passed.
      </p>
      <p>
        In Next.js and other runtimes with a Fetch-style <code>Request</code>, the usual cause is passing <code>request.headers</code> directly. Convert it first:{" "}
        <code>Object.fromEntries(request.headers)</code>.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. You passed a Headers object</h2>
      <p>
        The Node libraries expect a plain object and read it with <code>Object.keys</code>. A Fetch <code>Headers</code> instance keeps its values internally, so{" "}
        <code>Object.keys</code> returns an empty list and every header looks missing, even though the request carried all three. This affects Next.js route handlers, Hono, Remix, Bun,
        Deno and Cloudflare Workers.
      </p>
      <CodeBlock>{String.raw`// Fails: "Missing required headers"
wh.verify(body, request.headers);

// Works
wh.verify(body, Object.fromEntries(request.headers));`}</CodeBlock>
      <p>
        In Express and other Node servers, <code>req.headers</code> is already a plain object. In Python, pass <code>dict(request.headers)</code>. In Go, pass <code>r.Header</code>.
        Upper and lower case don&apos;t matter in any of them.
      </p>

      <h2>2. The library expects different header names</h2>
      <p>The same signature scheme is sent under two sets of names:</p>
      <ul>
        <li><strong>Standard Webhooks:</strong> <code>webhook-id</code>, <code>webhook-timestamp</code>, <code>webhook-signature</code></li>
        <li><strong>Svix:</strong> <code>svix-id</code>, <code>svix-timestamp</code>, <code>svix-signature</code></li>
      </ul>
      <p>
        The <code>svix</code> package accepts both. The <code>standardwebhooks</code> package accepts only the <code>webhook-</code> names, so it reports missing headers for a
        request that has the <code>svix-</code> ones. Use the <code>svix</code> package, or rename them:
      </p>
      <CodeBlock>{String.raw`import { Webhook } from "standardwebhooks";

new Webhook(secret).verify(body, {
  "webhook-id": request.headers.get("svix-id") ?? "",
  "webhook-timestamp": request.headers.get("svix-timestamp") ?? "",
  "webhook-signature": request.headers.get("svix-signature") ?? "",
});`}</CodeBlock>
      <p>
        Clerk&apos;s <code>verifyWebhook</code> is the reverse: it reads only the <code>svix-</code> names, and its error lists the ones it couldn&apos;t find.
      </p>

      <h2>3. The request didn&apos;t come from the sender</h2>
      <p>
        A test with <code>curl</code>, a health check, a crawler or a browser visit has no signature headers. Rejecting those with a 400 is correct. To test with a valid request, sign
        one yourself, as shown in{" "}
        <Link href="/guides/standard-webhooks-message-timestamp-too-old">the timestamp guide</Link>, or trigger a real event from the sender.
      </p>

      <h2>4. Something removed the headers</h2>
      <p>
        If real deliveries fail too, look at what sits in front of your code. A gateway or CDN can be set to forward only listed headers, and a function that re-posts the request
        has to copy them across. Forward all three headers and the body unchanged.
      </p>

      <h2>See which headers arrive</h2>
      <p>Log the header names, not their values, at the top of the handler:</p>
      <CodeBlock>{String.raw`// Fetch-style Request
console.log([...request.headers.keys()]);

// Express
console.log(Object.keys(req.headers));`}</CodeBlock>
    </>
  ),
  tool: {
    href: "/tools/webhook-tester",
    label: "webhook tester",
    pitch: (
      <>
        Point the sender at a free test URL and trigger an event. You&apos;ll see every header exactly as it was sent, so you can tell whether the sender left one out or your own setup
        lost it.
      </>
    ),
  },
  related: ["standard-webhooks-no-matching-signature-found", "standard-webhooks-message-timestamp-too-old"],
};
