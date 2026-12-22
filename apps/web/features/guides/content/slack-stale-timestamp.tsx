import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { slackTool } from "./slack-shared";

export const slackStaleTimestamp: Guide = {
  slug: "slack-request-timestamp-stale",
  provider: "slack",
  title: "Slack: “x-slack-request-timestamp must differ from system time by no more than 5 minutes or request is stale”",
  shortTitle: "x-slack-request-timestamp must differ from system time by no more than 5 minutes",
  metaTitle: "Fix Slack “x-slack-request-timestamp … or request is stale”",
  description:
    "Slack's libraries reject requests signed more than 5 minutes ago. Why Bolt says the request is stale or the “Timestamp is too old”, and how to fix clock drift, replayed requests, queued verification and test fixtures.",
  updated: "2026-12-22",
  libraries: "Bolt for JavaScript, Bolt for Python, slack_sdk, slack-go",
  messages: [
    {
      source: "Bolt for JavaScript (default HTTP receiver)",
      text: "Failed to verify authenticity: x-slack-request-timestamp must differ from system time by no more than 5 minutes or request is stale",
    },
    { source: "Bolt for JavaScript (ExpressReceiver)", text: "Slack request signing verification failed. Timestamp is too old." },
    { source: "Go (slack-go)", text: "timestamp is too old" },
    { source: "Bolt for Python (the same message as a bad signature)", text: "Invalid request signature detected (signature: v0=…, timestamp: …, body: …)" },
  ],
  answer: (
    <>
      <p>
        The <code>X-Slack-Request-Timestamp</code> header is more than five minutes behind your server&apos;s clock. The check stops someone replaying a captured request.
      </p>
      <p>
        If every request from Slack fails, your server&apos;s clock is running ahead. If only your own tests fail, you&apos;re sending a request that was signed too long ago.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. Your server&apos;s clock is wrong</h2>
      <p>
        Compare <code>date -u</code> on the server with a trusted clock. On Linux, <code>timedatectl status</code> shows whether NTP sync is active, and{" "}
        <code>timedatectl set-ntp true</code> turns it on. In local development, a virtual machine or container can drift after your laptop sleeps; restarting it usually resets the clock.
      </p>
      <p>
        Bolt for JavaScript only rejects old timestamps, so a clock that runs behind goes unnoticed there. The Python and Go libraries reject both directions, and slack-go says{" "}
        <code>timestamp is too old</code> for both.
      </p>

      <h2>2. You replayed a saved request</h2>
      <p>
        A request copied from ngrok, Postman or a log keeps its original timestamp. Changing the header doesn&apos;t help, because the timestamp is part of the signature: you&apos;ll get{" "}
        <Link href="/guides/slack-failed-to-verify-authenticity-signature-mismatch">“signature mismatch”</Link> instead. Run the slash command or click the button again, or sign a new
        request as shown below.
      </p>

      <h2>3. You verify after a queue</h2>
      <p>
        If you store requests and verify them in a worker, a backlog of more than five minutes makes valid requests fail. Verify when the request arrives, then queue the work.
        Slack expects a response within three seconds, so you need to acknowledge first and do slow work afterwards anyway.
      </p>

      <h2>4. Your tests use fixed headers</h2>
      <p>Sign the request when the test runs:</p>
      <CodeBlock>{String.raw`// Node
import { createHmac } from "node:crypto";

const timestamp = Math.floor(Date.now() / 1000);
const digest = createHmac("sha256", signingSecret)
  .update("v0:" + timestamp + ":" + body)
  .digest("hex");
const headers = {
  "x-slack-request-timestamp": String(timestamp),
  "x-slack-signature": "v0=" + digest,
};`}</CodeBlock>
      <CodeBlock>{String.raw`# Python
timestamp = str(int(time.time()))
headers = {
    "X-Slack-Request-Timestamp": timestamp,
    "X-Slack-Signature": SignatureVerifier(signing_secret).generate_signature(
        timestamp=timestamp, body=body
    ),
}`}</CodeBlock>

      <h2>5. The timestamp was read wrong</h2>
      <p>
        The header is Unix time in seconds. If you wrote the check yourself, compare it with <code>Date.now() / 1000</code>; comparing it with <code>Date.now()</code> makes every
        request look decades old.
      </p>

      <h2>Don&apos;t turn the check off</h2>
      <p>
        The five minutes are fixed in Slack&apos;s libraries, and Slack recommends the same limit. Without it, anyone who gets hold of one signed request can send it again at any time.
        Inside the window the same request can still arrive twice, so for Events API callbacks, skip any <code>event_id</code> you&apos;ve already handled.
      </p>
    </>
  ),
  tool: slackTool,
  related: ["slack-failed-to-verify-authenticity-signature-mismatch"],
};
