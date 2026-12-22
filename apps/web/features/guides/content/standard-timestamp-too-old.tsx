import Link from "next/link";
import { CodeBlock } from "@/components/code-block";
import type { Guide } from "../guide-page";
import { standardWebhooksTool } from "./standard-shared";

export const standardTimestampTooOld: Guide = {
  slug: "standard-webhooks-message-timestamp-too-old",
  provider: "standard-webhooks",
  title: "Svix and Standard Webhooks: “Message timestamp too old”",
  shortTitle: "Message timestamp too old (or too new)",
  metaTitle: "Fix “Message timestamp too old” (Svix, Standard Webhooks)",
  description:
    "Svix and Standard Webhooks libraries reject webhooks signed more than 5 minutes from your server's clock. What causes “Message timestamp too old” and “too new”, and how to fix replays, queues, clock drift and tests.",
  updated: "2026-12-22",
  libraries: "svix, standardwebhooks and @clerk/backend",
  messages: [
    { source: "Node.js and Python (svix, standardwebhooks)", text: "WebhookVerificationError: Message timestamp too old" },
    { source: "Go (svix)", text: "message timestamp too old" },
    { source: "Clerk (@clerk/backend)", text: "Unable to verify incoming webhook: Message timestamp too old" },
    { source: "Related: Node.js and Python", text: "WebhookVerificationError: Message timestamp too new" },
  ],
  answer: (
    <>
      <p>
        The <code>webhook-timestamp</code> (or <code>svix-timestamp</code>) header is more than five minutes behind your server&apos;s clock. The library rejects it so that a
        captured request can&apos;t be replayed later. “Too new” is the same check in the other direction.
      </p>
      <p>
        The library checks the timestamp before the signature, so this error says nothing about your body or secret. Either you&apos;re verifying the request long after
        it was sent, or your clock is wrong.
      </p>
    </>
  ),
  body: (
    <>
      <h2>1. You replayed a captured request</h2>
      <p>
        A request saved from a log, Postman or a webhook tester keeps its original timestamp, and five minutes later it&apos;s too old. You can&apos;t just edit the header, because
        the timestamp is part of what&apos;s signed. Ask the sender to deliver the message again, or sign a new request yourself with the code below.
      </p>

      <h2>2. You verify after a queue or a delay</h2>
      <p>
        If your handler stores the raw request and a worker verifies it later, verification fails whenever the queue backs up. Verify in the HTTP handler, as soon as the request
        arrives, then queue the event and return a 2xx.
      </p>

      <h2>3. Your server&apos;s clock is wrong</h2>
      <p>
        If every webhook fails, suspect the clock. A clock that runs ahead gives “too old”; one that runs behind gives “too new”. Compare <code>date -u</code> on the server with a
        trusted clock. On Linux, <code>timedatectl status</code> shows whether NTP sync is active, and <code>timedatectl set-ntp true</code> turns it on. Virtual machines and containers on
        a laptop can drift after it sleeps.
      </p>

      <h2>4. The timestamp is in milliseconds</h2>
      <p>
        This one gives “too new”, and only happens when you sign the requests yourself. The header is Unix time in seconds, so <code>Date.now()</code> is off by a factor of a
        thousand. Use <code>Math.floor(Date.now() / 1000)</code>.
      </p>

      <h2>5. Your tests use a fixed timestamp</h2>
      <p>A fixture with hard-coded headers passes on the day you write it. Sign the payload when the test runs instead; both libraries have a <code>sign</code> method:</p>
      <CodeBlock>{String.raw`// Node
const wh = new Webhook(secret);
const id = "msg_test";
const now = new Date();
const headers = {
  "webhook-id": id,
  "webhook-timestamp": String(Math.floor(now.getTime() / 1000)),
  "webhook-signature": wh.sign(id, now, payload),
};
wh.verify(payload, headers);`}</CodeBlock>
      <CodeBlock>{String.raw`# Python
wh = Webhook(secret)
msg_id = "msg_test"
now = datetime.now(tz=timezone.utc)
headers = {
    "webhook-id": msg_id,
    "webhook-timestamp": str(int(now.timestamp())),
    "webhook-signature": wh.sign(msg_id, now, payload),
}
wh.verify(payload, headers)`}</CodeBlock>

      <h2>Can you raise the tolerance?</h2>
      <p>
        Not in the Node and Python libraries, where five minutes is fixed. The Go libraries have <code>VerifyIgnoringTimestamp</code>, which turns the check off completely. Use it only
        where you have another defense against replays, such as rejecting message IDs you&apos;ve already processed. You need to track IDs anyway, because{" "}
        a retry repeats the same <code>webhook-id</code> and the same event can arrive more than once.
      </p>
      <p>
        Once the timestamp is right, the signature is checked next. If that fails, see{" "}
        <Link href="/guides/standard-webhooks-no-matching-signature-found">“No matching signature found”</Link>.
      </p>
    </>
  ),
  tool: standardWebhooksTool,
  related: ["standard-webhooks-no-matching-signature-found", "standard-webhooks-missing-required-headers"],
};
