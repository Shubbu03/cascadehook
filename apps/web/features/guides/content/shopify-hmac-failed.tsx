import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";

export const shopifyHmacFailed: Guide = {
  slug: "shopify-webhook-hmac-validation-failed",
  provider: "shopify",
  title: "Shopify: “Webhook HMAC validation failed”",
  shortTitle: "Webhook HMAC validation failed",
  metaTitle: "Fix Shopify “Webhook HMAC validation failed” (invalid_hmac, 401)",
  description:
    "Why Shopify webhooks fail with “Webhook HMAC validation failed”, invalid_hmac or a 401: a parsed body, hex instead of Base64, the wrong secret, or webhooks created in the store admin. Fixes for app templates, Express, Next.js and Flask.",
  updated: "2026-12-24",
  libraries: "@shopify/shopify-api, @shopify/shopify-app-react-router, @shopify/shopify-app-remix",
  messages: [
    { source: "App templates (React Router, Remix), with a 401 response", text: "Webhook HMAC validation failed" },
    {
      source: "Node.js (@shopify/shopify-api), debug log",
      text: "Webhook HMAC validation failed. Please note that events manually triggered from a store's Notifications settings will fail this validation. To test this, please use the CLI or trigger the actual event in a development store.",
    },
    { source: "Node.js (@shopify/shopify-api), result of webhooks.validate", text: "{ valid: false, reason: 'invalid_hmac' }" },
  ],
  answer: (
    <>
      <p>
        The HMAC-SHA256 of the body, keyed with your app&apos;s client secret, isn&apos;t the value in <code>X-Shopify-Hmac-Sha256</code>. Check three things: the body is the raw bytes
        Shopify sent, the secret is this app&apos;s <strong>client secret</strong>, and the digest is <strong>Base64</strong>, not hex.
      </p>
      <p>
        Also check where the webhook came from. One created or tested under <strong>Settings → Notifications</strong> in the store admin isn&apos;t signed with your app&apos;s
        secret, so it fails even when your code is right.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. The body was parsed before validation</h2>
      <p>
        Shopify signs the exact body. After <code>express.json()</code> or <code>request.json()</code>, turning the object back into a string can change number formatting, escaping
        and spacing, and the HMAC with them.
      </p>

      <h3>Shopify&apos;s app templates</h3>
      <p>
        <code>authenticate.webhook</code> reads and checks the body for you. Call it first, and use the <code>payload</code> it returns instead of reading the request yourself:
      </p>
      <CodeBlock>{String.raw`export const action = async ({ request }) => {
  const { topic, shop, payload } = await authenticate.webhook(request);
  // Handle the webhook
  return new Response();
};`}</CodeBlock>

      <h3>Express with @shopify/shopify-api</h3>
      <CodeBlock>{String.raw`// Register this route before app.use(express.json()).
app.post("/webhooks/shopify", express.text({ type: "*/*" }), async (req, res) => {
  const result = await shopify.webhooks.validate({
    rawBody: req.body, // a string
    rawRequest: req,
    rawResponse: res,
  });
  if (!result.valid) {
    console.log("Shopify webhook rejected:", result.reason);
    return res.sendStatus(401);
  }
  const payload = JSON.parse(req.body);
  // Handle the webhook, then:
  res.sendStatus(200);
});

app.use(express.json());`}</CodeBlock>
      <p>
        <code>result.reason</code> tells you more than the log line. <code>missing_hmac</code> means the header wasn&apos;t there, <code>missing_body</code> means the body was empty, and only{" "}
        <code>invalid_hmac</code> means they didn&apos;t match.
      </p>

      <h3>Next.js App Router, without a library</h3>
      <CodeBlock>{String.raw`// app/api/webhooks/shopify/route.ts
import { createHmac, timingSafeEqual } from "node:crypto";

export async function POST(request: Request) {
  const body = await request.text(); // not request.json()
  const expected = createHmac("sha256", process.env.SHOPIFY_API_SECRET!).update(body).digest();
  const received = Buffer.from(request.headers.get("x-shopify-hmac-sha256") ?? "", "base64");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return new Response(null, { status: 401 });
  }
  const payload = JSON.parse(body);
  // Handle the webhook
  return new Response(null, { status: 200 });
}`}</CodeBlock>

      <h3>Flask</h3>
      <CodeBlock>{String.raw`@app.post("/webhooks/shopify")
def shopify_webhook():
    body = request.get_data()  # bytes, before request.json
    digest = hmac.new(SHOPIFY_API_SECRET.encode(), body, hashlib.sha256).digest()
    expected = base64.b64encode(digest).decode()
    if not hmac.compare_digest(expected, request.headers.get("X-Shopify-Hmac-Sha256", "")):
        return "", 401
    # Handle request.get_json()
    return "", 200`}</CodeBlock>

      <h2>2. The digest is hex instead of Base64</h2>
      <p>
        Shopify uses both formats, which is why copied code often fails. Webhooks carry a <strong>Base64</strong> HMAC in a header. The <code>hmac</code> query parameter on OAuth and app
        URLs is <strong>hex</strong>, and it covers the query string rather than a body. A webhook header is 44 characters long and ends in <code>=</code>; if your digest has 64 characters,
        it&apos;s hex.
      </p>

      <h2>3. The secret is wrong</h2>
      <ul>
        <li><strong>Use the client secret</strong> from your app&apos;s settings, usually stored as <code>SHOPIFY_API_SECRET</code>. The client ID (API key) and Admin API access tokens, which start with <code>shpat_</code>, don&apos;t sign webhooks.</li>
        <li><strong>Check that it&apos;s the same app.</strong> Development and production apps have different secrets, and the webhook is signed with the secret of the app that subscribed to it.</li>
        <li><strong>Remember recent rotations.</strong> The old secret stays active until you revoke it, and Shopify signs webhooks with the oldest active one. Accept both until you&apos;ve revoked the old secret and nothing verifies with it anymore; the switch can take up to an hour.</li>
      </ul>

      <h2>4. The webhook was created in the store admin</h2>
      <p>
        Webhooks added under Settings → Notifications → Webhooks belong to the store, not to an app, and <strong>Send test</strong> in a webhook&apos;s menu there has the same limitation. Developers
        report that they&apos;re signed with the key shown on that page. Verify them with that key, or subscribe through your app instead.
      </p>
      <p>
        To test an app&apos;s webhooks, trigger the real event in a development store, or use <code>shopify app webhook trigger</code> from the Shopify CLI with your app&apos;s client secret.
      </p>

      <h2>5. The body isn&apos;t a JSON object</h2>
      <p>
        Recent versions of <code>@shopify/shopify-api</code> also return <code>invalid_hmac</code> when the HMAC is correct but the body doesn&apos;t start with <code>{"{"}</code> or isn&apos;t
        valid JSON. Shopify&apos;s own webhooks always pass. If you see this with a test you signed yourself, send a JSON object.
      </p>

      <h2>Return 401 when validation fails</h2>
      <p>
        Respond with <code>401 Unauthorized</code> to a bad HMAC, not a 200 or a 500. Shopify requires it for the mandatory compliance webhooks, such as{" "}
        <code>customers/data_request</code>, and an app that accepts an invalid HMAC can fail review.
      </p>
      <p>
        The app templates write this message at debug level, so you may only see the 401. Set <code>logger: {"{ level: LogSeverity.Debug }"}</code> in <code>shopifyApp</code> to show it.
      </p>
    </>
  ),
  tool: {
    href: "/tools/shopify-webhook-hmac-verifier",
    label: "Shopify webhook HMAC verifier",
    pitch: (
      <>
        Paste <code>X-Shopify-Hmac-Sha256</code>, your app&apos;s client secret and the raw body. The verifier tells you whether the body, the secret or the encoding is the problem. It runs
        in your browser, so nothing you paste is sent anywhere.
      </>
    ),
  },
  related: [],
};
