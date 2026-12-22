import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { stripeTool } from "./stripe-shared";

export const stripeNoSignaturesFound: Guide = {
  slug: "stripe-no-signatures-found-matching-expected-signature",
  provider: "stripe",
  title: "Stripe: “No signatures found matching the expected signature for payload”",
  shortTitle: "No signatures found matching the expected signature for payload",
  metaTitle: "Fix Stripe “No signatures found matching the expected signature for payload”",
  description:
    "Why Stripe webhook verification fails with “No signatures found matching the expected signature for payload”, and the raw-body fix for Express, Next.js, NestJS, Fastify, Workers, Flask, Django, FastAPI and Go.",
  updated: "2026-12-18",
  libraries: "stripe-node, stripe-python, stripe-go",
  messages: [
    {
      source: "Node.js (stripe)",
      text: "StripeSignatureVerificationError: No signatures found matching the expected signature for payload. Are you passing the raw request body you received from Stripe?",
    },
    { source: "Python (stripe)", text: "SignatureVerificationError: No signatures found matching the expected signature for payload" },
    { source: "Go (stripe-go)", text: "webhook had no valid signature" },
  ],
  answer: (
    <>
      <p>
        Stripe&apos;s library computed an HMAC-SHA256 of the request body with the signing secret you passed, and it didn&apos;t match any <code>v1</code> signature
        in the <code>Stripe-Signature</code> header. One of three inputs is wrong: the body, the secret, or the header.
      </p>
      <p>
        Nine times out of ten it&apos;s the body. A JSON parser read it before Stripe&apos;s library did, and the bytes you verified aren&apos;t the bytes Stripe signed.
        Pass the raw body, exactly as received, to <code>constructEvent</code>. If the body is right, the secret belongs to a different endpoint.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. The body was parsed before you verified it</h2>
      <p>
        Stripe signs the exact bytes it sends: indented JSON, in its own key order, with its own escaping. Once a framework parses that into an object, you can&apos;t get those
        bytes back. <code>JSON.stringify(req.body)</code> produces compact JSON with different whitespace, so the HMAC changes even though the data is identical.
      </p>
      <p>
        This is the usual path to this error in Node: Express&apos;s JSON parser runs first, Stripe&apos;s library throws{" "}
        <Link href="/guides/stripe-webhook-payload-must-be-string-or-buffer">“Webhook payload must be provided as a string or a Buffer”</Link>, and the quick fix of passing{" "}
        <code>JSON.stringify(req.body)</code> turns it into this one. The real fix is to read the raw body on the webhook route. Here&apos;s how in each framework.
      </p>

      <h3>Express</h3>
      <CodeBlock>{String.raw`// Register the webhook route before app.use(express.json()).
// If express.json() runs first, express.raw() never sees the body.
app.post("/webhooks/stripe", express.raw({ type: "application/json" }), (req, res) => {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body, // a Buffer
      req.headers["stripe-signature"],
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    return res.status(400).send("Invalid signature");
  }
  // Handle event, then:
  res.sendStatus(200);
});

app.use(express.json());`}</CodeBlock>

      <h3>Next.js App Router (route handler)</h3>
      <CodeBlock>{String.raw`// app/api/webhooks/stripe/route.ts
export async function POST(request: Request) {
  const body = await request.text(); // not request.json()
  const signature = request.headers.get("stripe-signature");
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, signature!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  // Handle event
  return new Response(null, { status: 200 });
}`}</CodeBlock>

      <h3>Next.js Pages Router (API route)</h3>
      <CodeBlock>{String.raw`// pages/api/webhooks/stripe.ts
export const config = { api: { bodyParser: false } };

async function rawBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  const event = stripe.webhooks.constructEvent(
    await rawBody(req),
    req.headers["stripe-signature"],
    process.env.STRIPE_WEBHOOK_SECRET,
  );
  // Handle event
  res.status(200).end();
}`}</CodeBlock>

      <h3>NestJS</h3>
      <CodeBlock>{String.raw`// main.ts
const app = await NestFactory.create(AppModule, { rawBody: true });

// stripe.controller.ts
@Post("webhooks/stripe")
handle(@Req() req: RawBodyRequest<Request>, @Headers("stripe-signature") signature: string) {
  const event = this.stripe.webhooks.constructEvent(req.rawBody!, signature, this.secret);
  // Handle event
}`}</CodeBlock>

      <h3>Fastify</h3>
      <CodeBlock>{String.raw`// Content type parsers are scoped to the plugin, so other routes still get parsed JSON.
fastify.register(async (scope) => {
  scope.addContentTypeParser("application/json", { parseAs: "buffer" }, (_req, body, done) => done(null, body));
  scope.post("/webhooks/stripe", async (request, reply) => {
    const event = stripe.webhooks.constructEvent(
      request.body as Buffer,
      request.headers["stripe-signature"] as string,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
    // Handle event
    return reply.send();
  });
});`}</CodeBlock>

      <h3>Cloudflare Workers, Hono, Deno and Supabase Edge Functions</h3>
      <p>
        These runtimes have Web Crypto instead of Node&apos;s <code>crypto</code>, so use the async method. Calling <code>constructEvent</code> there fails with a different error:{" "}
        <Link href="/guides/stripe-subtlecryptoprovider-synchronous-context">“SubtleCryptoProvider cannot be used in a synchronous context”</Link>.
      </p>
      <CodeBlock>{String.raw`app.post("/webhooks/stripe", async (c) => {
  const body = await c.req.text();
  const event = await stripe.webhooks.constructEventAsync(
    body,
    c.req.header("stripe-signature")!,
    c.env.STRIPE_WEBHOOK_SECRET,
    undefined,
    Stripe.createSubtleCryptoProvider(),
  );
  // Handle event
  return c.body(null, 200);
});`}</CodeBlock>

      <h3>Flask</h3>
      <CodeBlock>{String.raw`@app.post("/webhooks/stripe")
def stripe_webhook():
    payload = request.get_data()  # bytes, before request.json
    signature = request.headers.get("Stripe-Signature")
    try:
        event = stripe.Webhook.construct_event(payload, signature, endpoint_secret)
    except stripe.SignatureVerificationError:
        return "Invalid signature", 400
    # Handle event
    return "", 200`}</CodeBlock>

      <h3>Django</h3>
      <CodeBlock>{String.raw`@csrf_exempt
@require_POST
def stripe_webhook(request):
    try:
        event = stripe.Webhook.construct_event(
            request.body,  # bytes; don't json.loads first
            request.headers.get("Stripe-Signature"),
            settings.STRIPE_WEBHOOK_SECRET,
        )
    except stripe.SignatureVerificationError:
        return HttpResponse(status=400)
    # Handle event
    return HttpResponse(status=200)`}</CodeBlock>

      <h3>FastAPI</h3>
      <CodeBlock>{String.raw`@app.post("/webhooks/stripe")
async def stripe_webhook(request: Request):
    payload = await request.body()  # not await request.json()
    try:
        event = stripe.Webhook.construct_event(
            payload, request.headers.get("stripe-signature"), endpoint_secret
        )
    except stripe.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid signature")
    # Handle event
    return {}`}</CodeBlock>

      <h3>Go (net/http)</h3>
      <CodeBlock>{String.raw`func stripeWebhook(w http.ResponseWriter, r *http.Request) {
	payload, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 65536))
	if err != nil {
		http.Error(w, "read error", http.StatusServiceUnavailable)
		return
	}
	// Verify the bytes before json.Unmarshal; don't re-marshal a struct.
	event, err := webhook.ConstructEvent(payload, r.Header.Get("Stripe-Signature"), endpointSecret)
	if err != nil {
		http.Error(w, "invalid signature", http.StatusBadRequest)
		return
	}
	_ = event // Handle event
	w.WriteHeader(http.StatusOK)
}`}</CodeBlock>

      <h2>2. The signing secret belongs to a different endpoint</h2>
      <p>If the body is raw and verification still fails, check the secret. Each of these has its own <code>whsec_</code> value:</p>
      <ul>
        <li><strong>The Stripe CLI.</strong> <code>stripe listen</code> prints a signing secret that only signs events it forwards. It isn&apos;t the secret of any Dashboard endpoint, so a value that works locally fails in production.</li>
        <li><strong>Test mode and live mode.</strong> They never share endpoints or secrets.</li>
        <li><strong>Each endpoint.</strong> Two destinations pointing at the same URL still sign with different secrets.</li>
        <li><strong>A rolled secret.</strong> After you roll it, the old one stops working when its expiry passes. Your deployed environment variable may still hold the old value.</li>
      </ul>
      <p>
        Recent versions of the Node and Python libraries detect this case and say so instead:{" "}
        <Link href="/guides/stripe-webhook-signing-secret-mismatch">“This request may not have originated from Stripe”</Link>, with the length and last four characters of the
        secret Stripe expected.
      </p>

      <h2>3. The secret has whitespace or quotes in it</h2>
      <p>
        Stripe uses the whole <code>whsec_…</code> string, as text, as the HMAC key. A trailing newline from <code>echo secret &gt;&gt; .env</code>, quotes copied into a hosting
        provider&apos;s environment variable form, or a stripped <code>whsec_</code> prefix all change the key. The Node library adds{" "}
        <code>Note: The provided signing secret contains whitespace</code> to the error when it spots this. Trim the value when you load it.
      </p>

      <h2>4. Something between Stripe and your code changed the body</h2>
      <p>
        A proxy, API gateway or webhook forwarding tool that parses and re-serializes JSON breaks the signature the same way your own parser would. Common cases: an API Gateway
        REST API mapping template, a Worker in front of your origin that calls <code>request.json()</code> and forwards the result, and a Lambda behind an HTTP API that receives
        the body Base64-encoded (decode it when <code>event.isBase64Encoded</code> is true). Recent Stripe libraries name this case too:{" "}
        <Link href="/guides/stripe-webhook-request-body-differs">“The request body you passed to this function differs from the request body sent by Stripe”</Link>.
      </p>

      <h2>5. The request didn&apos;t come from Stripe</h2>
      <p>
        A request replayed from Postman or curl with an edited body, or a test fixture with a hand-written header, won&apos;t verify. In tests, sign the payload at runtime:{" "}
        <code>stripe.webhooks.generateTestHeaderString</code> in Node, <code>stripe.WebhookSignature.generate_signature_header</code> in Python, or{" "}
        <code>webhook.GenerateTestSignedPayload</code> in Go. For end-to-end checks, run <code>stripe listen --forward-to</code> and <code>stripe trigger</code>.
      </p>

      <h2>Don&apos;t skip verification to make it pass</h2>
      <p>
        Without the check, anyone who finds your webhook URL can post a fake <code>checkout.session.completed</code> and get an order fulfilled. Fix the input instead; the
        verifier below tells you which one is wrong.
      </p>
    </>
  ),
  tool: stripeTool,
  related: [
    "stripe-webhook-payload-must-be-string-or-buffer",
    "stripe-webhook-signing-secret-mismatch",
    "stripe-webhook-request-body-differs",
    "stripe-timestamp-outside-tolerance-zone",
  ],
};
