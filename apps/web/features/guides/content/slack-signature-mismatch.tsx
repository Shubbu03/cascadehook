import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { slackTool } from "./slack-shared";

export const slackSignatureMismatch: Guide = {
  slug: "slack-failed-to-verify-authenticity-signature-mismatch",
  provider: "slack",
  title: "Slack: “Failed to verify authenticity: signature mismatch”",
  shortTitle: "Failed to verify authenticity: signature mismatch",
  metaTitle: "Fix Slack “Failed to verify authenticity: signature mismatch”",
  description:
    "Why Slack request verification fails with “signature mismatch” in Bolt, slack_sdk or slack-go: the wrong signing secret, or a form body parsed before the check. Fixes for Bolt, Express, Next.js, Flask and Go.",
  updated: "2026-12-22",
  libraries: "Bolt for JavaScript, Bolt for Python, slack_sdk, slack-go",
  messages: [
    { source: "Bolt for JavaScript (default HTTP receiver)", text: "Failed to parse and verify the request data: Failed to verify authenticity: signature mismatch" },
    { source: "Bolt for JavaScript (ExpressReceiver)", text: "Slack request signing verification failed. Signature mismatch." },
    { source: "Bolt for Python", text: "Invalid request signature detected (signature: v0=…, timestamp: …, body: …)" },
    { source: "Go (slack-go)", text: "invalid signature" },
  ],
  answer: (
    <>
      <p>
        The signature your code calculated doesn&apos;t match <code>X-Slack-Signature</code>. If Bolt reads the request itself, the <strong>signing secret</strong> is almost always wrong:
        it&apos;s from another app, or it&apos;s a different credential.
      </p>
      <p>
        If you verify requests yourself, check the body first. Slash commands and button clicks arrive as form data, and you have to verify the raw form body before anything parses it.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. The signing secret is wrong</h2>
      <p>
        Copy it from your app&apos;s settings: <strong>Basic Information</strong> → <strong>App Credentials</strong> → <strong>Signing Secret</strong>. These are easy to mix up with it:
      </p>
      <ul>
        <li><strong>The Client Secret</strong>, on the same page, which is for OAuth.</li>
        <li><strong>The Verification Token</strong>, also there, which is deprecated and never signs anything.</li>
        <li><strong>A token</strong> starting with <code>xoxb-</code>, <code>xoxp-</code> or <code>xapp-</code>.</li>
        <li><strong>Another app&apos;s signing secret.</strong> A development and a production app each have their own.</li>
      </ul>
      <p>
        If someone regenerated the secret, the deployed value is out of date. An unset variable gives a different message in Bolt for JavaScript:{" "}
        <code>signingSecret is empty or undefined</code>.
      </p>

      <h2>2. The body was parsed before the check</h2>
      <p>
        Slack signs <code>v0:timestamp:body</code> using the exact bytes it sent. Slash commands and interactive components send <code>application/x-www-form-urlencoded</code>, and
        rebuilding that string from parsed fields rarely gives the same escaping. For interactive components, sign the whole <code>payload=…</code> body, not the JSON inside it.
      </p>

      <h3>Express without Bolt&apos;s receiver</h3>
      <CodeBlock>{String.raw`import { verifySlackRequest } from "@slack/bolt";

// Register this route before app.use(express.json()) and express.urlencoded().
app.post("/slack/commands", express.raw({ type: "*/*" }), (req, res) => {
  const body = req.body.toString("utf8");
  try {
    verifySlackRequest({
      signingSecret: process.env.SLACK_SIGNING_SECRET,
      body,
      headers: {
        "x-slack-signature": req.get("x-slack-signature") ?? "",
        "x-slack-request-timestamp": Number(req.get("x-slack-request-timestamp")),
      },
    });
  } catch (err) {
    return res.sendStatus(401);
  }
  const command = new URLSearchParams(body);
  res.send("Got " + command.get("command"));
});`}</CodeBlock>

      <h3>Next.js App Router (route handler)</h3>
      <CodeBlock>{String.raw`// app/api/slack/route.ts
export async function POST(request: Request) {
  const body = await request.text(); // not request.formData() or request.json()
  try {
    verifySlackRequest({
      signingSecret: process.env.SLACK_SIGNING_SECRET!,
      body,
      headers: {
        "x-slack-signature": request.headers.get("x-slack-signature") ?? "",
        "x-slack-request-timestamp": Number(request.headers.get("x-slack-request-timestamp")),
      },
    });
  } catch {
    return new Response(null, { status: 401 });
  }
  // Parse body, then handle it
  return new Response(null, { status: 200 });
}`}</CodeBlock>

      <h3>Flask</h3>
      <CodeBlock>{String.raw`from slack_sdk.signature import SignatureVerifier

verifier = SignatureVerifier(os.environ["SLACK_SIGNING_SECRET"])

@app.post("/slack/commands")
def slack_command():
    body = request.get_data()  # before request.form
    if not verifier.is_valid_request(body, request.headers):
        return "", 401
    return "Got " + request.form["command"]`}</CodeBlock>
      <p>
        <code>is_valid_request</code> returns <code>False</code> for every failure, so it won&apos;t tell you whether the secret, the body or the{" "}
        <Link href="/guides/slack-request-timestamp-stale">timestamp</Link> was the problem.
      </p>

      <h3>Go (slack-go)</h3>
      <CodeBlock>{String.raw`func slackCommand(w http.ResponseWriter, r *http.Request) {
	body, err := io.ReadAll(http.MaxBytesReader(w, r.Body, 1<<20))
	if err != nil {
		http.Error(w, "read error", http.StatusBadRequest)
		return
	}
	verifier, err := slack.NewSecretsVerifier(r.Header, signingSecret)
	if err == nil {
		_, err = verifier.Write(body)
	}
	if err == nil {
		err = verifier.Ensure()
	}
	if err != nil {
		http.Error(w, "invalid signature", http.StatusUnauthorized)
		return
	}
	r.Body = io.NopCloser(bytes.NewReader(body)) // so r.ParseForm still works
	w.WriteHeader(http.StatusOK)
}`}</CodeBlock>

      <h2>3. Your own middleware runs before Bolt</h2>
      <p>
        Bolt reads and verifies the raw request for you. If you mount an <code>ExpressReceiver</code> in an existing Express app after <code>express.json()</code>, the body is already gone and
        Bolt logs <code>Failed to read request body</code> with <code>stream is not readable</code>. Mount the receiver first:
      </p>
      <CodeBlock>{String.raw`const receiver = new ExpressReceiver({ signingSecret: process.env.SLACK_SIGNING_SECRET });

app.use(receiver.app); // before any body parser
app.use(express.json());`}</CodeBlock>

      <h2>4. The base string is wrong</h2>
      <p>If you calculate the signature by hand, check each part:</p>
      <ul>
        <li>The string is <code>v0:</code>, the timestamp, <code>:</code> and the body. Slack uses colons; Stripe and Standard Webhooks use periods.</li>
        <li>The timestamp is the value of <code>X-Slack-Request-Timestamp</code>, not the current time.</li>
        <li>The digest is hex, with <code>v0=</code> in front.</li>
      </ul>

      <h2>5. Something changed the body on the way</h2>
      <p>
        On AWS Lambda, the body can arrive Base64-encoded. Decode it when <code>event.isBase64Encoded</code> is true, or use Bolt&apos;s <code>AwsLambdaReceiver</code>. A gateway or
        proxy that converts form data to JSON also breaks the signature; pass the request through unchanged.
      </p>
    </>
  ),
  tool: slackTool,
  related: ["slack-request-timestamp-stale"],
};
