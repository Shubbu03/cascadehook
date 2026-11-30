import { siteURL } from "@/lib/site";
import { verifierContents } from "./content";
import type { Adapter, ProviderId } from "./verifier/core";
import { adapters } from "./verifier/providers";

export const comparisonPath = "/tools/webhook-signature-comparison";
export const comparisonChecked = "November 7, 2026";

type ComparisonRow = {
  name: string;
  verifier?: string;
  headers: string[];
  message: string;
  algorithm: string;
  encoding: string;
  key: string;
  tolerance: string;
  retries: string;
  deadline: string;
  source: { label: string; href: string };
  checked: string;
};

type Policy = Pick<ComparisonRow, "retries" | "deadline" | "source"> & { tolerance?: string };

// Retry, deadline, and tolerance policies come from each provider's documentation;
// update `comparisonChecked` whenever they are re-checked.
const policies: Record<ProviderId, Policy> = {
  "standard-webhooks": {
    retries: "Recommends exponential backoff with jitter over several days. Each sender sets its own schedule.",
    deadline: "Recommends a 15 to 30 second timeout.",
    tolerance: "Not fixed by the spec. The official libraries allow 5 minutes.",
    source: { label: "Standard Webhooks specification", href: "https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md" },
  },
  stripe: {
    retries: "Up to three days with exponential backoff in live mode; three times over a few hours in a sandbox.",
    deadline: "Not stated. Stripe asks for a quick 2xx before any slow work.",
    source: { label: "Stripe: Receive events in your webhook endpoint", href: "https://docs.stripe.com/webhooks" },
  },
  github: {
    retries: "None. Failed deliveries must be redelivered by hand or through the REST API.",
    deadline: "10 seconds.",
    source: { label: "GitHub: Handling failed webhook deliveries", href: "https://docs.github.com/en/webhooks/using-webhooks/handling-failed-webhook-deliveries" },
  },
  shopify: {
    retries: "Up to eight times over four hours. The subscription is removed if failures persist.",
    deadline: "5 seconds.",
    source: { label: "Shopify: Troubleshooting webhooks", href: "https://shopify.dev/docs/apps/build/webhooks/troubleshooting-webhooks" },
  },
  slack: {
    retries: "Up to three retries: almost immediately, after 1 minute, and after 5 minutes.",
    deadline: "3 seconds.",
    source: { label: "Slack: Events API", href: "https://docs.slack.dev/apis/events-api/" },
  },
};

function keyHandling(adapter: Adapter) {
  const secret = adapter.fields.find((field) => field.name === "secret")?.label ?? "Secret";
  return adapter.textKey ? `${secret}, used as text` : `${secret}, with the whsec_ prefix removed and the rest Base64-decoded`;
}

function tolerance(adapter: Adapter) {
  if (!adapter.tolerance) return "None. No timestamp is signed, so a signature never expires.";
  return `${adapter.tolerance.seconds / 60} minutes, using ${adapter.tolerance.label}`;
}

function providerRow(id: ProviderId): ComparisonRow {
  const adapter = adapters[id];
  const { tolerance: policyTolerance, ...policy } = policies[id];
  return {
    name: adapter.name,
    verifier: verifierContents.find((content) => content.provider === id)?.path,
    headers: adapter.fields.filter((field) => field.name !== "secret").map((field) => field.label),
    message: adapter.formula,
    algorithm: "HMAC-SHA256",
    encoding: adapter.encoding === "hex" ? "Hex" : "Base64",
    key: keyHandling(adapter),
    tolerance: policyTolerance ?? tolerance(adapter),
    ...policy,
    checked: comparisonChecked,
  };
}

const othersChecked = "November 30, 2026";

// Senders without a verifier here, from each provider's documentation on othersChecked.
// "Not stated" means the cited pages don't say; never fill these in from memory.
const otherRows: ComparisonRow[] = [
  {
    name: "Discord (interactions)",
    headers: ["X-Signature-Ed25519", "X-Signature-Timestamp"],
    message: "timestamp + body",
    algorithm: "Ed25519",
    encoding: "Hex",
    key: "Application public key from the Developer Portal",
    tolerance: "Not stated.",
    retries: "Not stated.",
    deadline: "3 seconds for the initial response.",
    source: { label: "Discord: Receiving and responding", href: "https://docs.discord.com/developers/interactions/receiving-and-responding" },
  },
  {
    name: "HubSpot (v3)",
    headers: ["X-HubSpot-Signature-v3", "X-HubSpot-Request-Timestamp"],
    message: "method + URI + body + timestamp",
    algorithm: "HMAC-SHA256",
    encoding: "Base64",
    key: "App client secret, used as text",
    tolerance: "5 minutes.",
    retries: "Not stated on the validation page.",
    deadline: "Not stated on the validation page.",
    source: { label: "HubSpot: Validating requests", href: "https://developers.hubspot.com/docs/api/webhooks/validating-requests" },
  },
  {
    name: "Linear",
    headers: ["Linear-Signature", "Linear-Delivery", "Linear-Timestamp"],
    message: "body",
    algorithm: "HMAC-SHA256",
    encoding: "Hex",
    key: "Webhook signing secret",
    tolerance: "Recommends rejecting a webhookTimestamp (in the body) more than 1 minute old.",
    retries: "Up to 3 retries: after 1 minute, 1 hour, and 6 hours.",
    deadline: "5 seconds.",
    source: { label: "Linear: Webhooks", href: "https://linear.app/developers/webhooks" },
  },
  {
    name: "Paddle Billing",
    headers: ["Paddle-Signature (ts=…;h1=…)"],
    message: "ts + \":\" + body",
    algorithm: "HMAC-SHA256",
    encoding: "Hex",
    key: "Endpoint secret key (pdl_ntfset_…), used as text",
    tolerance: "5 seconds by default.",
    retries: "Up to 60 attempts over about two days in live mode, waiting 60 × n^1.1 seconds; 3 attempts within about two minutes in a sandbox.",
    deadline: "5 seconds.",
    source: { label: "Paddle: Respond to webhooks", href: "https://developer.paddle.com/webhooks/respond-to-webhooks" },
  },
  {
    name: "PayPal",
    headers: ["paypal-transmission-id", "paypal-transmission-time", "paypal-transmission-sig", "paypal-cert-url"],
    message: "transmission ID | transmission time | webhook ID | CRC32 of body",
    algorithm: "SHA256withRSA",
    encoding: "Base64",
    key: "Public key from the certificate at paypal-cert-url, or PayPal's verify API",
    tolerance: "Not stated.",
    retries: "Up to 25 times over 3 days, then marked failed and resendable by hand.",
    deadline: "Not stated.",
    source: { label: "PayPal: Webhooks", href: "https://developer.paypal.com/api/rest/webhooks/rest/" },
  },
  {
    name: "Postmark",
    headers: ["None (X-PM-Webhook-Trace-Id for deduplication)"],
    message: "Not signed",
    algorithm: "None",
    encoding: "None",
    key: "Basic auth credentials in the URL, plus IP allowlisting",
    tolerance: "None.",
    retries: "On 5xx, 408, 429, and network errors: after 1, 5, 10, 10, 10, and 15 minutes. Other 4xx are dropped.",
    deadline: "Not stated as a number.",
    source: { label: "Postmark: Webhooks overview", href: "https://postmarkapp.com/developer/webhooks/webhooks-overview" },
  },
  {
    name: "Razorpay",
    headers: ["X-Razorpay-Signature", "x-razorpay-event-id"],
    message: "body",
    algorithm: "HMAC-SHA256",
    encoding: "Hex",
    key: "Webhook secret from the dashboard",
    tolerance: "None. Deduplicate on x-razorpay-event-id.",
    retries: "Exponential backoff for 24 hours after the event; the webhook is then disabled.",
    deadline: "5 seconds.",
    source: { label: "Razorpay: Webhooks", href: "https://razorpay.com/docs/webhooks/" },
  },
  {
    name: "SendGrid (Event Webhook)",
    headers: ["X-Twilio-Email-Event-Webhook-Signature", "X-Twilio-Email-Event-Webhook-Timestamp"],
    message: "timestamp + body",
    algorithm: "ECDSA with SHA-256",
    encoding: "Base64 (DER)",
    key: "Per-webhook ECDSA public key shown in SendGrid",
    tolerance: "Not stated.",
    retries: "Not stated.",
    deadline: "Not stated.",
    source: { label: "SendGrid: Event Webhook security", href: "https://www.twilio.com/docs/sendgrid/for-developers/tracking-events/getting-started-event-webhook-security-features" },
  },
  {
    name: "Square",
    headers: ["x-square-hmacsha256-signature"],
    message: "notification URL and body",
    algorithm: "HMAC-SHA256",
    encoding: "Not stated (the sample is Base64)",
    key: "Subscription signature key",
    tolerance: "None. Deduplicate on event_id.",
    retries: "11 retries for up to 24 hours, 1 minute to 8 hours apart.",
    deadline: "10 seconds.",
    source: { label: "Square: Webhooks overview", href: "https://developer.squareup.com/docs/webhooks/overview" },
  },
  {
    name: "Svix (Clerk, Resend, others)",
    headers: ["svix-id", "svix-timestamp", "svix-signature"],
    message: "id + \".\" + timestamp + \".\" + body",
    algorithm: "HMAC-SHA256",
    encoding: "Base64",
    key: "whsec_ secret with the prefix removed and the rest Base64-decoded",
    tolerance: "Left to the receiver.",
    retries: "8 attempts: immediately, then after 5 seconds, 5 minutes, 30 minutes, 2 hours, 5 hours, 10 hours, and 10 hours.",
    deadline: "30 seconds.",
    source: { label: "Svix: Retries", href: "https://docs.svix.com/retries" },
  },
  {
    name: "Twilio",
    headers: ["X-Twilio-Signature"],
    message: "full URL + sorted POST params (name + value)",
    algorithm: "HMAC-SHA1",
    encoding: "Base64",
    key: "Account auth token, used as text",
    tolerance: "None.",
    retries: "1 retry on connection or TLS failure by default; configurable to 5 with URL connection overrides.",
    deadline: "15 seconds by default.",
    source: { label: "Twilio: Webhook connection overrides", href: "https://www.twilio.com/docs/usage/webhooks/webhooks-connection-overrides" },
  },
  {
    name: "Twitch EventSub",
    headers: ["Twitch-Eventsub-Message-Signature", "Twitch-Eventsub-Message-Id", "Twitch-Eventsub-Message-Timestamp"],
    message: "message ID + timestamp + body",
    algorithm: "HMAC-SHA256",
    encoding: "Hex, prefixed sha256=",
    key: "Secret set when subscribing (10–100 ASCII characters)",
    tolerance: "Not stated.",
    retries: "At least once; resends when unsure. Count not stated. Repeated failures revoke the subscription.",
    deadline: "\"A few seconds\".",
    source: { label: "Twitch: Handling webhook events", href: "https://dev.twitch.tv/docs/eventsub/handling-webhook-events/" },
  },
  {
    name: "Typeform",
    headers: ["Typeform-Signature"],
    message: "body",
    algorithm: "HMAC-SHA256",
    encoding: "Base64, prefixed sha256=",
    key: "Webhook secret set through the API",
    tolerance: "None.",
    retries: "For 408, 423, 429, and 503: every 2–3 minutes for 10 hours. Other failures back off from 5 minutes to 4 hours. 404 and 410 disable the webhook.",
    deadline: "30 seconds.",
    source: { label: "Typeform: Webhooks", href: "https://www.typeform.com/developers/webhooks/" },
  },
  {
    name: "Zoom",
    headers: ["x-zm-signature (v0=…)", "x-zm-request-timestamp"],
    message: "\"v0:\" + timestamp + \":\" + body",
    algorithm: "HMAC-SHA256",
    encoding: "Hex, prefixed v0=",
    key: "Webhook secret token",
    tolerance: "Not stated.",
    retries: "3 retries for 5xx and connection errors: after 5, 20, and 60 more minutes.",
    deadline: "3 seconds.",
    source: { label: "Zoom: Webhooks", href: "https://developers.zoom.us/docs/api/webhooks/" },
  },
].map((row) => ({ ...row, checked: othersChecked }));

// Cascadehook signs with Standard Webhooks; the limits mirror
// deliveries/lease.go and delivery/outcome.go in apps/server.
const cascadehookRow: ComparisonRow = {
  ...providerRow("standard-webhooks"),
  name: "Cascadehook",
  tolerance: "5 minutes in the reference receivers.",
  retries: "Up to 8 attempts within 72 hours, with jittered backoff from about 15 seconds to 18 hours. 408, 429, 5xx, timeouts, and network errors are retried; Retry-After can lengthen a wait.",
  deadline: "30 seconds per attempt.",
  source: { label: "Cascadehook: Deliveries, retries, and replay", href: siteURL + "/docs/concepts/deliveries" },
};

export const comparisonRows = [...(Object.keys(policies) as ProviderId[]).map(providerRow), ...otherRows, cascadehookRow];

export const comparisonSummary =
  "How 19 webhook senders sign requests and retry failures. Most sign with HMAC-SHA256, but Twilio uses HMAC-SHA1, SendGrid ECDSA, PayPal RSA, Discord Ed25519, and Postmark doesn't sign at all. They also differ in what is signed, how the signature is encoded, how the secret becomes the key, whether a timestamp limits replays, and how failed deliveries are retried.";

export const comparisonNotes = [
  "GitHub, Shopify, Razorpay, Square, and Typeform sign only the body (Square adds the URL), so a captured request keeps a valid signature indefinitely. Deduplicate on the provider's delivery or event ID to resist replays.",
  "Stripe, Slack, Standard Webhooks, Svix, Paddle, Zoom, Twitch, and HubSpot sign a timestamp with the body, so receivers can reject old requests. Paddle's default window is only 5 seconds; keep the server clock synced with NTP.",
  "SendGrid, PayPal, and Discord sign with a private key and publish the public key, so a leaked receiver configuration can't be used to forge requests.",
  "Twilio, HubSpot, and Square include the request URL in what is signed. A proxy or load balancer that changes the scheme, host, or path breaks verification.",
  "Postmark doesn't sign webhooks. Protect the endpoint with basic auth in the webhook URL and Postmark's IP ranges.",
  "Standard Webhooks also signs the message ID, which doubles as an idempotency key for the receiver.",
  "Standard Webhooks decodes its whsec_ secret from Base64, while Stripe uses its whsec_ secret as text. Treating one like the other is a common cause of mismatches.",
  "Response deadlines range from 3 seconds (Slack, Discord, Zoom) to 30 seconds (Svix, Typeform, Cascadehook). Acknowledge quickly and move slow work to a queue.",
];

function cell(text: string) {
  return text.replace(/\|/g, "\\|");
}

export function comparisonMarkdown() {
  const signing = comparisonRows.map((row) =>
    `| ${row.name} | ${row.headers.map((header) => "`" + header + "`").join(", ")} | \`${cell(row.message)}\` | ${row.algorithm} | ${cell(row.encoding)} | ${cell(row.key)} | ${cell(row.tolerance)} |`,
  );
  const delivery = comparisonRows.map((row) => `| ${row.name} | ${cell(row.retries)} | ${cell(row.deadline)} | [${row.source.label}](${row.source.href}), checked ${row.checked} |`);
  const verifiers = comparisonRows
    .filter((row) => row.verifier && row.name !== "Cascadehook")
    .map((row) => `- [${row.name} verifier](${siteURL}${row.verifier}.md)`);
  return [
    "# Webhook signature schemes compared",
    comparisonSummary,
    "## How each request is signed",
    "| Scheme | Headers | Signed message | Algorithm | Encoding | Key | Timestamp tolerance |\n| --- | --- | --- | --- | --- | --- | --- |\n" + signing.join("\n"),
    "## Retries and response deadlines",
    "| Sender | Automatic retries | Response deadline | Source |\n| --- | --- | --- | --- |\n" + delivery.join("\n"),
    "## What the differences mean",
    comparisonNotes.map((note) => "- " + note).join("\n"),
    "## Verifiers",
    verifiers.join("\n"),
    "Each row was checked against the provider's documentation on the date shown. \"Not stated\" means the cited documentation doesn't say.",
  ].join("\n\n");
}
