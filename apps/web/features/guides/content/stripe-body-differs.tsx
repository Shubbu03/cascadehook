import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { stripeTool } from "./stripe-shared";

export const stripeBodyDiffers: Guide = {
  slug: "stripe-webhook-request-body-differs",
  provider: "stripe",
  title: "Stripe: “The request body you passed to this function differs from the request body sent by Stripe”",
  shortTitle: "The request body you passed differs from the request body sent by Stripe",
  metaTitle: "Stripe Webhook “Request Body Differs From the Body Sent by Stripe”: Fix",
  description:
    "Stripe's libraries report “The request body you passed to this function differs from the request body sent by Stripe” when the body was changed before verification. How to use the SHA-256 hint in the message to find where.",
  updated: "2026-12-18",
  libraries: "stripe-node, stripe-python (recent versions)",
  messages: [
    {
      source: "Node.js and Python (stripe)",
      text: "Webhook signature verification failed.\n\nThe request body you passed to this function differs from the request body sent by Stripe to this webhook destination.\nThe SHA-256 hash of the body should end in `<8 hex characters>`. However, the SHA-256 hash of the body you provided ends in `<8 hex characters>`.\n\nMake sure your code does not reformat or otherwise alter the raw HTTP request body before passing it to this function.",
    },
  ],
  answer: (
    <>
      <p>
        Your secret is fine; the body isn&apos;t. Something between Stripe and <code>constructEvent</code> changed the bytes: a JSON parser, a re-serialization, a proxy or a
        text decoding step.
      </p>
      <p>
        The message gives you the last eight hex characters of the SHA-256 hash Stripe expects. Hash the body at each step of your pipeline and the first step that doesn&apos;t
        match is the one changing it.
      </p>
    </>
  ),
  body: (
    <>
      <h2>Find the step that changes the body</h2>
      <p>
        Add this check temporarily, at the start of the webhook handler and again just before verification. It prints only a hash suffix, never the body, so it&apos;s safe to log.
      </p>
      <CodeBlock>{String.raw`import { createHash } from "node:crypto";

const suffix = (body) => createHash("sha256").update(body).digest("hex").slice(-8);
console.log("stripe body sha256 ends in", suffix(rawBody));`}</CodeBlock>
      <CodeBlock>{String.raw`import hashlib

print("stripe body sha256 ends in", hashlib.sha256(raw_body).hexdigest()[-8:])`}</CodeBlock>
      <p>
        If the suffix already differs at the top of your handler, the change happened before your code: in middleware, the framework or the infrastructure in front of it. If
        it matches there but not at the verification call, the change is in your own code.
      </p>

      <h2>What changes the body</h2>
      <h3>Parsing and re-serializing</h3>
      <p>
        Stripe sends indented JSON. <code>JSON.stringify(req.body)</code>, <code>json.dumps(request.json)</code> or re-marshalling a struct in Go gives you compact JSON, and
        possibly different key order and escaping. Same data, different bytes. Read the raw body instead; the{" "}
        <Link href="/guides/stripe-no-signatures-found-matching-expected-signature">framework-by-framework fixes</Link> cover Express, Next.js, NestJS, Fastify, Flask, Django,
        FastAPI and Go.
      </p>
      <h3>Decoding the bytes with the wrong encoding</h3>
      <p>
        Stripe&apos;s bodies are UTF-8. Converting the buffer to a string as Latin-1 or <code>binary</code>, then hashing that string as UTF-8, changes every non-ASCII
        character. The tell: most events verify, but ones with an accented customer name or a non-English product description fail. Pass the <code>Buffer</code> itself.
      </p>
      <h3>A proxy or forwarding tool</h3>
      <p>
        An API Gateway REST API mapping template, an edge function that parses and re-posts the request, or a webhook relay that pretty-prints or minifies JSON will all
        change the body. Configure them to pass the body through untouched. Stripe&apos;s Node library asks for this explicitly: preserve the exact body, &ldquo;including JSON
        formatting and new line style&rdquo;.
      </p>
      <h3>A Base64-encoded body on AWS Lambda</h3>
      <p>
        Behind an API Gateway HTTP API or a Lambda function URL, <code>event.body</code> can arrive Base64-encoded. When <code>event.isBase64Encoded</code> is true, verify{" "}
        <code>Buffer.from(event.body, &quot;base64&quot;)</code>, not the encoded string.
      </p>

      <h2>See exactly what Stripe sent</h2>
      <p>
        To compare against the original, point a test-mode destination at a URL from the free{" "}
        <Link href="/tools/webhook-tester">webhook tester</Link> and trigger an event. It shows the body and headers byte for byte, as Stripe sent them.
      </p>
    </>
  ),
  tool: stripeTool,
  related: [
    "stripe-no-signatures-found-matching-expected-signature",
    "stripe-webhook-payload-must-be-string-or-buffer",
    "stripe-webhook-signing-secret-mismatch",
  ],
};
