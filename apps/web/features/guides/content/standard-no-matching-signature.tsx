import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { standardWebhooksTool } from "./standard-shared";

export const standardNoMatchingSignature: Guide = {
  slug: "standard-webhooks-no-matching-signature-found",
  provider: "standard-webhooks",
  title: "Svix and Standard Webhooks: “No matching signature found”",
  shortTitle: "No matching signature found",
  metaTitle: "Fix “No matching signature found” (Svix, Standard Webhooks, Clerk)",
  description:
    "Why Svix, Standard Webhooks and Clerk webhook verification fails with “No matching signature found”, and how to fix the raw body or the signing secret in Express, Next.js, Flask, FastAPI and Go.",
  updated: "2026-12-22",
  libraries: "svix, standardwebhooks and @clerk/backend",
  messages: [
    { source: "Node.js (svix, standardwebhooks)", text: "WebhookVerificationError: No matching signature found" },
    { source: "Python (svix, standardwebhooks)", text: "WebhookVerificationError: No matching signature found" },
    { source: "Go (svix)", text: "no matching signature found" },
    { source: "Go (standardwebhooks)", text: "unable to verify payload, err: no matching signature found" },
    { source: "Clerk (@clerk/backend)", text: "Unable to verify incoming webhook: No matching signature found" },
  ],
  answer: (
    <>
      <p>
        The library signed the body you passed with the secret you passed, and the result didn&apos;t match any signature in the header. Either the body isn&apos;t the exact
        bytes that were sent, or the secret belongs to a different endpoint.
      </p>
      <p>
        You can rule out the rest. These libraries check that the headers are present and the timestamp is recent before they compare signatures, so if you see this error, both
        of those already passed.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. The body was parsed before you verified it</h2>
      <p>
        The signature covers <code>id.timestamp.body</code>, where the body is the exact bytes sent. Once a framework parses it, <code>JSON.stringify(req.body)</code> gives you
        the same data with different whitespace or escaping, and a different signature. Read the raw body, verify it, then parse it.
      </p>
      <p>
        The examples below import <code>Webhook</code> from <code>svix</code> or <code>standardwebhooks</code>; the code is the same for both.
      </p>

      <h3>Express</h3>
      <CodeBlock>{String.raw`const wh = new Webhook(process.env.WEBHOOK_SECRET);

// Register this route before app.use(express.json()).
app.post("/webhooks", express.raw({ type: "application/json" }), (req, res) => {
  try {
    wh.verify(req.body, req.headers); // req.body is a Buffer
  } catch (err) {
    return res.status(400).send("Invalid signature");
  }
  const event = JSON.parse(req.body);
  // Handle event, then:
  res.sendStatus(204);
});

app.use(express.json());`}</CodeBlock>

      <h3>Next.js App Router (route handler)</h3>
      <CodeBlock>{String.raw`// app/api/webhooks/route.ts
const wh = new Webhook(process.env.WEBHOOK_SECRET!);

export async function POST(request: Request) {
  const body = await request.text(); // not request.json()
  try {
    wh.verify(body, Object.fromEntries(request.headers));
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }
  const event = JSON.parse(body);
  // Handle event
  return new Response(null, { status: 204 });
}`}</CodeBlock>

      <h3>Flask</h3>
      <CodeBlock>{String.raw`@app.post("/webhooks")
def webhook():
    payload = request.get_data()  # bytes, before request.json
    try:
        wh.verify(payload, dict(request.headers))
    except WebhookVerificationError:
        return "Invalid signature", 400
    event = json.loads(payload)
    # Handle event
    return "", 204`}</CodeBlock>

      <h3>FastAPI</h3>
      <CodeBlock>{String.raw`@app.post("/webhooks", status_code=204)
async def webhook(request: Request):
    payload = await request.body()  # not await request.json()
    try:
        wh.verify(payload, dict(request.headers))
    except WebhookVerificationError:
        raise HTTPException(status_code=400, detail="Invalid signature")
    event = json.loads(payload)
    # Handle event`}</CodeBlock>

      <h3>Go (net/http)</h3>
      <CodeBlock>{String.raw`func webhook(w http.ResponseWriter, r *http.Request) {
	payload, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1<<20))
	if err != nil {
		http.Error(w, "read error", http.StatusBadRequest)
		return
	}
	// Verify the bytes before json.Unmarshal; don't re-marshal a struct.
	if err := wh.Verify(payload, r.Header); err != nil {
		http.Error(w, "invalid signature", http.StatusBadRequest)
		return
	}
	// Handle payload
	w.WriteHeader(http.StatusNoContent)
}`}</CodeBlock>
      <p>
        On NestJS, Fastify or the Next.js Pages Router, the raw body setup is the same as for Stripe; copy it from the{" "}
        <Link href="/guides/stripe-no-signatures-found-matching-expected-signature">framework-by-framework examples</Link> and change the verify call.
      </p>

      <h2>2. The secret belongs to a different endpoint</h2>
      <p>
        Each endpoint has its own <code>whsec_</code> secret. If your sender lets you register several endpoints, or has separate development and production environments, check that
        the deployed variable holds the secret of the endpoint that&apos;s receiving this request. After a rotation, the old secret stops working once the sender&apos;s grace
        period ends.
      </p>
      <p>
        A valid secret for the wrong endpoint gives this error. A damaged one usually fails sooner, when you create the <code>Webhook</code>: the Node library throws a Base64 error for a
        truncated or quoted value, and <code>Expected secret to be of type string</code> when the environment variable isn&apos;t set.
      </p>

      <h2>3. Something changed the body on the way</h2>
      <p>
        A proxy, API gateway or forwarding function that parses JSON and sends it on again changes the bytes just as your own parser would. On AWS Lambda, the body can arrive
        Base64-encoded: when <code>event.isBase64Encoded</code> is true, verify <code>Buffer.from(event.body, &quot;base64&quot;)</code>.
      </p>

      <h2>4. The header holds a different kind of signature</h2>
      <p>
        The signature header is a space-separated list, and the <code>Webhook</code> class only accepts entries that start with <code>v1,</code>. If every entry starts with something else,
        such as <code>v2a,</code>, the sender signs with a private key and you verify with its public key. No <code>whsec_</code> secret will match. The{" "}
        <code>standardwebhooks</code> package has a separate <code>WebhookAsymmetric</code> class for <code>v2a</code>.
      </p>

      <h2>5. You wrote the check yourself</h2>
      <p>Hand-written verification that never matches usually has one of these mistakes:</p>
      <ul>
        <li><strong>The secret is used as text.</strong> Remove <code>whsec_</code> and Base64-decode the rest; the decoded bytes are the key. Stripe also uses a <code>whsec_</code> prefix but takes the whole string as the key, so its code doesn&apos;t carry over.</li>
        <li><strong>Only the body is signed.</strong> The signed message is the ID, the timestamp and the body, joined with periods.</li>
        <li><strong>The digest is hex.</strong> The signature is Base64.</li>
        <li><strong>The whole header is compared.</strong> Split it on spaces and accept any matching <code>v1</code> entry. There are two while a secret is being rotated.</li>
      </ul>
      <p>
        The <Link href="/tools/webhook-signature-verifier">signature verifier</Link> page has a working implementation in Node.js, Python and Go.
      </p>
    </>
  ),
  tool: standardWebhooksTool,
  related: ["standard-webhooks-message-timestamp-too-old", "standard-webhooks-missing-required-headers"],
};
