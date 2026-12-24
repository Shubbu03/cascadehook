import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";

export const githubSignatureMismatch: Guide = {
  slug: "github-webhook-signature-does-not-match",
  provider: "github",
  title: "GitHub: “signature does not match event payload and secret”",
  shortTitle: "signature does not match event payload and secret",
  metaTitle: "Fix GitHub Webhook “signature does not match event payload and secret”",
  description:
    "Why Octokit says “signature does not match event payload and secret” for a GitHub webhook: a parsed body, a Buffer instead of a string, form-encoded payloads, or the wrong secret. Fixes for Express, Next.js, Flask and Go.",
  updated: "2026-12-24",
  libraries: "@octokit/webhooks, go-github",
  messages: [
    { source: "Node.js (@octokit/webhooks)", text: "[@octokit/webhooks] signature does not match event payload and secret" },
    { source: "Go (go-github)", text: "payload signature check failed" },
    { source: "Related: @octokit/webhooks-methods", text: "[@octokit/webhooks-methods] eventPayload must be a string" },
  ],
  answer: (
    <>
      <p>
        The HMAC-SHA256 of the payload you passed, keyed with your secret, isn&apos;t the one in <code>X-Hub-Signature-256</code>. Usually the payload was parsed and turned back
        into JSON, so it&apos;s no longer the bytes GitHub signed.
      </p>
      <p>
        With Octokit, check the type too. <code>verifyAndReceive</code> needs the raw body as a <strong>string</strong>. Give it a <code>Buffer</code> or a parsed object and it reports
        this same error, even when the secret is right.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. The payload isn&apos;t the raw body as a string</h2>
      <p>
        Pass the body exactly as GitHub sent it, decoded as UTF-8. Don&apos;t pass <code>req.body</code> after a JSON parser, <code>JSON.stringify(req.body)</code>, or a{" "}
        <code>Buffer</code>.
      </p>

      <h3>Express</h3>
      <CodeBlock>{String.raw`const webhooks = new Webhooks({ secret: process.env.GITHUB_WEBHOOK_SECRET });

// Register this route before app.use(express.json()).
app.post("/webhooks/github", express.raw({ type: "application/json" }), async (req, res) => {
  try {
    await webhooks.verifyAndReceive({
      id: req.get("x-github-delivery"),
      name: req.get("x-github-event"),
      signature: req.get("x-hub-signature-256"),
      payload: req.body.toString("utf8"), // a string, not the Buffer
    });
  } catch (err) {
    return res.sendStatus(400);
  }
  res.sendStatus(204);
});

app.use(express.json());`}</CodeBlock>
      <p>
        <code>verifyAndReceive</code> also throws when one of your event handlers does, so log the error before you assume it&apos;s the signature.
      </p>

      <h3>Express with Octokit&apos;s middleware</h3>
      <p>
        <code>createNodeMiddleware</code> reads the body itself, so mount it before <code>express.json()</code>. In the wrong order you don&apos;t get a signature error: the body
        has already been consumed, the middleware waits for it, and GitHub gets <code>202 still processing</code> while your handlers never run.
      </p>
      <CodeBlock>{String.raw`app.use(createNodeMiddleware(webhooks, { path: "/webhooks/github" }));
app.use(express.json());`}</CodeBlock>

      <h3>Next.js App Router (route handler)</h3>
      <CodeBlock>{String.raw`// app/api/webhooks/github/route.ts
export async function POST(request: Request) {
  try {
    await webhooks.verifyAndReceive({
      id: request.headers.get("x-github-delivery")!,
      name: request.headers.get("x-github-event")!,
      signature: request.headers.get("x-hub-signature-256")!,
      payload: await request.text(), // not request.json()
    });
  } catch {
    return new Response("Invalid request", { status: 400 });
  }
  return new Response(null, { status: 204 });
}`}</CodeBlock>

      <h3>Flask</h3>
      <CodeBlock>{String.raw`@app.post("/webhooks/github")
def github_webhook():
    payload = request.get_data()  # bytes, before request.json
    digest = hmac.new(GITHUB_WEBHOOK_SECRET.encode(), payload, hashlib.sha256).hexdigest()
    signature = request.headers.get("X-Hub-Signature-256", "")
    if not hmac.compare_digest("sha256=" + digest, signature):
        return "Invalid signature", 400
    # Handle request.get_json()
    return "", 204`}</CodeBlock>

      <h3>Go (go-github)</h3>
      <CodeBlock>{String.raw`func githubWebhook(w http.ResponseWriter, r *http.Request) {
	// Reads r.Body, so nothing else may read it first.
	payload, err := github.ValidatePayload(r, []byte(secret))
	if err != nil {
		http.Error(w, "invalid signature", http.StatusBadRequest)
		return
	}
	event, err := github.ParseWebHook(github.WebHookType(r), payload)
	if err != nil {
		http.Error(w, "unknown event", http.StatusBadRequest)
		return
	}
	_ = event // Handle event
	w.WriteHeader(http.StatusNoContent)
}`}</CodeBlock>

      <h2>2. The webhook sends form data</h2>
      <p>
        A GitHub webhook&apos;s content type can be <code>application/x-www-form-urlencoded</code>. The body is then <code>payload=</code> followed by URL-encoded JSON, and GitHub
        signs that whole form body. Verifying the JSON from the <code>payload</code> field always fails.
      </p>
      <p>
        The simplest fix is to edit the webhook and set <strong>Content type</strong> to <code>application/json</code>. Octokit&apos;s middleware requires it and answers anything else
        with a 415. go-github&apos;s <code>ValidatePayload</code> handles both.
      </p>

      <h2>3. The secret is wrong</h2>
      <ul>
        <li><strong>It&apos;s from another webhook.</strong> Repository, organization and GitHub App webhooks each have their own secret.</li>
        <li><strong>It&apos;s another credential.</strong> A personal access token, an app&apos;s client secret or its private key won&apos;t work.</li>
        <li><strong>It has extra characters.</strong> A trailing newline or quotes from an <code>.env</code> file become part of the key.</li>
        <li><strong>It was changed in one place.</strong> To change a secret without failures, accept both for a while. Octokit takes the old one in <code>additionalSecrets</code>:</li>
      </ul>
      <CodeBlock>{String.raw`const webhooks = new Webhooks({
  secret: process.env.GITHUB_WEBHOOK_SECRET,
  additionalSecrets: [process.env.GITHUB_WEBHOOK_SECRET_OLD],
});`}</CodeBlock>

      <h2>4. The wrong signature header</h2>
      <p>
        GitHub sends two. <code>X-Hub-Signature-256</code> is HMAC-SHA256 and the one to use. <code>X-Hub-Signature</code> is an older SHA-1 signature, and Octokit rejects it. The
        value includes a <code>sha256=</code> prefix: keep it when you call Octokit, and handle it on both sides if you compare the digests yourself.
      </p>
      <p>
        If the webhook has no secret, GitHub sends neither header. Octokit&apos;s middleware then says <code>Required headers missing: x-hub-signature-256</code>, and go-github
        says <code>missing signature</code>. Add a secret in the webhook&apos;s settings.
      </p>

      <h2>5. The body was decoded or changed on the way</h2>
      <p>
        If most deliveries verify but some fail, look at the ones with emoji or accented characters in a commit message or name. Reading the body as Latin-1 instead of UTF-8 breaks
        only those. If every delivery fails, check for a proxy, gateway or forwarding function that re-encodes the JSON.
      </p>

      <h2>Test the fix</h2>
      <p>
        Open the webhook&apos;s settings, go to <strong>Recent deliveries</strong>, click a delivery&apos;s ID, then click <strong>Redeliver</strong>. For a GitHub App, the list is under{" "}
        <strong>Advanced</strong> in the app&apos;s settings. GitHub only lists deliveries from the past 3 days. Each delivery also shows the headers and payload GitHub sent and the
        response your server returned. To test your code without GitHub, use the published test values on the{" "}
        <Link href="/tools/github-webhook-signature-verifier">GitHub verifier</Link> page.
      </p>
    </>
  ),
  tool: {
    href: "/tools/github-webhook-signature-verifier",
    label: "GitHub webhook signature verifier",
    pitch: (
      <>
        Paste <code>X-Hub-Signature-256</code>, your webhook secret and the raw payload. The verifier tells you whether the body, the secret or the header is the problem. It runs in
        your browser, so nothing you paste is sent anywhere.
      </>
    ),
  },
  related: [],
};
