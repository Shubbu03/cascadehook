import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { stripeTool } from "./stripe-shared";

export const stripePayloadStringOrBuffer: Guide = {
  slug: "stripe-webhook-payload-must-be-string-or-buffer",
  provider: "stripe",
  title: "Stripe: “Webhook payload must be provided as a string or a Buffer”",
  shortTitle: "Webhook payload must be provided as a string or a Buffer",
  metaTitle: "Fix Stripe “Webhook payload must be provided as a string or a Buffer”",
  description:
    "Stripe's Node library throws “Webhook payload must be provided as a string or a Buffer” when a JSON parser ran first. How to get the raw body in Express, NestJS, Next.js and Firebase, and why JSON.stringify doesn't fix it.",
  updated: "2026-12-18",
  libraries: "stripe-node",
  messages: [
    {
      source: "Node.js (stripe)",
      text: "StripeSignatureVerificationError: Webhook payload must be provided as a string or a Buffer (https://nodejs.org/api/buffer.html) instance representing the _raw_ request body.Payload was provided as a parsed JavaScript object instead. \nSignature verification is impossible without access to the original signed material.",
    },
  ],
  answer: (
    <>
      <p>
        You passed <code>req.body</code> after a JSON parser had already turned it into an object. Stripe signs the raw bytes it sent, so <code>constructEvent</code> needs
        those bytes as a <code>Buffer</code> or string. Give the webhook route a raw body parser, or skip the JSON parser for that one path.
      </p>
      <p>
        Don&apos;t pass <code>JSON.stringify(req.body)</code>. It gets past this error, but the re-serialized JSON isn&apos;t byte-for-byte what Stripe signed, so you get{" "}
        <Link href="/guides/stripe-no-signatures-found-matching-expected-signature">“No signatures found matching the expected signature for payload”</Link> instead.
      </p>
    </>
  ),
  body: (
    <>
      <h2>Why it happens</h2>
      <p>
        Stripe&apos;s library checks the type of the payload before it computes anything. A plain object means a parser has run, and once it has, the original bytes (Stripe&apos;s
        indentation, key order and escaping) are gone. There&apos;s nothing to verify against, so the library refuses rather than guess.
      </p>

      <h2>Express: the JSON parser runs first</h2>
      <p>
        <code>app.use(express.json())</code> parses every request body before your routes run, including the webhook. A route-level <code>express.raw()</code> doesn&apos;t
        help if it comes after: by then the stream has been read and <code>req.body</code> is already the parsed object. Pick one of these.
      </p>
      <h3>Register the webhook route first</h3>
      <CodeBlock>{String.raw`app.post("/webhooks/stripe", express.raw({ type: "application/json" }), stripeWebhook);

// Everything registered after this line gets parsed JSON as usual.
app.use(express.json());`}</CodeBlock>
      <h3>Skip the JSON parser for the webhook path</h3>
      <CodeBlock>{String.raw`const json = express.json();
app.use((req, res, next) => (req.originalUrl === "/webhooks/stripe" ? next() : json(req, res, next)));

app.post("/webhooks/stripe", express.raw({ type: "application/json" }), stripeWebhook);`}</CodeBlock>
      <h3>Keep a copy of the raw bytes while parsing</h3>
      <CodeBlock>{String.raw`app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf; // the exact bytes, kept alongside the parsed body
  },
}));

// In the handler:
stripe.webhooks.constructEvent(req.rawBody, req.headers["stripe-signature"], secret);`}</CodeBlock>

      <h2>NestJS</h2>
      <p>NestJS parses JSON by default. Turn on raw body support and read <code>req.rawBody</code> in the webhook controller:</p>
      <CodeBlock>{String.raw`const app = await NestFactory.create(AppModule, { rawBody: true });

@Post("webhooks/stripe")
handle(@Req() req: RawBodyRequest<Request>, @Headers("stripe-signature") signature: string) {
  return this.stripe.webhooks.constructEvent(req.rawBody!, signature, this.secret);
}`}</CodeBlock>

      <h2>Next.js</h2>
      <p>
        In the App Router, read <code>await request.text()</code> instead of <code>await request.json()</code>. In the Pages Router, the built-in body parser is on by default:
        export <code>{`config = { api: { bodyParser: false } }`}</code> from the API route and read the request stream into a <code>Buffer</code>. The{" "}
        <Link href="/guides/stripe-no-signatures-found-matching-expected-signature">full code for both</Link> is in the guide to the signature mismatch error.
      </p>

      <h2>Firebase Cloud Functions and Google Cloud Functions</h2>
      <p>
        HTTP functions parse JSON bodies for you, but they keep the original bytes on <code>req.rawBody</code>. Pass that to <code>constructEvent</code>, not{" "}
        <code>req.body</code>.
      </p>

      <h2>AWS Lambda</h2>
      <p>
        <code>event.body</code> is already a string, so this error usually means something called <code>JSON.parse</code> on it first. Pass <code>event.body</code> as it
        arrives. If <code>event.isBase64Encoded</code> is true, pass <code>Buffer.from(event.body, &quot;base64&quot;)</code>.
      </p>

      <h2>Check it worked</h2>
      <p>
        Log <code>Buffer.isBuffer(req.body)</code> (or <code>typeof body === &quot;string&quot;</code>) right before <code>constructEvent</code>. It should be true. Then send a test
        event with <code>stripe trigger payment_intent.succeeded</code> while <code>stripe listen --forward-to</code> points at your route.
      </p>
    </>
  ),
  tool: stripeTool,
  related: [
    "stripe-no-signatures-found-matching-expected-signature",
    "stripe-webhook-request-body-differs",
    "stripe-no-signature-header-value",
  ],
};
