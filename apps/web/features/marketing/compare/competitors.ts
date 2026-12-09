import { siteName } from "@/lib/site";
import { count, defaultRetryHours, deliveryLimits, freePlan, monthlyDeliveries, monthlyPrice, paidPlans } from "../limits";

// Update whenever competitor facts are re-checked against their docs and pricing pages.
export const competitorsChecked = "November 28, 2026";
export const competitorsUpdated = "2026-12-09";

export type Competitor = {
  slug: string;
  name: string;
  // Shown after the product name in links and breadcrumbs, e.g. "vs Svix".
  linkLabel: string;
  blurb: string;
  // Trademark holder; set only for third-party products.
  owner?: string;
  chooseThemTitle?: string;
  switchingTitle?: string;
  metaTitle: string;
  title: string;
  description: string;
  summary: string;
  note?: string;
  // Overrides competitorsChecked when this competitor was re-checked separately.
  checked?: string;
  reasons?: string[];
  faq?: { question: string; answer: string }[];
  rows: { label: string; ours: string; theirs: string; ahead?: boolean }[];
  tableNote: string;
  chooseThem: string;
  chooseUs: string;
  switching: string[];
  sources: { label: string; href: string }[];
};

const [starter, growth] = [...paidPlans].sort((a, b) => a.monthly_cents - b.monthly_cents);
const plans = [freePlan, starter, growth];
const perPlan = (value: (plan: typeof freePlan) => number, unit = "") =>
  plans.map((plan, index) => `${value(plan)}${index === 0 ? unit : ""} (${plan.name})`).join(", ");

const ourRetries = `${deliveryLimits.attempts} attempts by default, 15 seconds to 18 hours apart (about ${defaultRetryHours} hours in all). Set your own delays on any plan, within a fixed ${deliveryLimits.windowHours}-hour window`;
const ourPlans = `${monthlyPrice(starter)} a month for ${monthlyDeliveries(starter)} deliveries (${starter.name}), ${monthlyPrice(growth)} for ${monthlyDeliveries(growth)} (${growth.name})`;
const ourHistory = perPlan((plan) => plan.retention_days, " days");
const ourMembers = perPlan((plan) => plan.limits.members);
const ourFree = `${monthlyDeliveries(freePlan)} deliveries a month, ${freePlan.retention_days}-day history; no card`;

const dollars = (value: number) => "$" + (Number.isInteger(value) ? value : value.toFixed(2));
const svixBasic = (deliveries: number) => dollars(20 + Math.max(0, deliveries - 50_000) * 0.0001);
const outpostStarter = (deliveries: number) => dollars(Math.ceil(Math.max(0, deliveries - 50_000) / 10_000) * 0.1);
const atVolume = (plan: typeof starter) => `At ${count(plan.limits.monthly_deliveries)} a month`;
const fanOut = "Assumes one endpoint per event. The services count fan-out differently:";

const svix: Competitor = {
  slug: "svix-alternative",
  name: "Svix",
  linkLabel: "vs Svix",
  owner: "Svix",
  blurb: "The most complete service, with a customer portal and SDKs. Cascadehook costs less at 100,000 and 500,000 deliveries a month.",
  metaTitle: `Svix Alternative for Small Teams: ${siteName} vs Svix`,
  title: "A Svix alternative for small teams",
  description: `Looking for a Svix alternative? ${siteName} vs Svix on price at 100,000 and 500,000 deliveries, retries, signing, portals, and SDKs, plus other Svix alternatives.`,
  summary: `Svix is the most complete webhook sending service: an embeddable customer portal on every plan, SDKs in nine languages, uptime SLAs, and enterprise compliance. ${siteName} does less. It's a REST API with strict endpoint checks and a record of every attempt, starting at ${monthlyPrice(starter)} a month. If your customers need to manage their own endpoints today, choose Svix. If you manage endpoints from your own app and want a smaller bill, ${siteName} fits.`,
  checked: "December 9, 2026",
  reasons: [
    "The plan after Basic is Professional, from $490 a month. The unbranded customer portal, static source IPs, object storage endpoints, and the SOC 2 report start there.",
    "Custom retry schedules are on Enterprise only. Every other plan uses the standard schedule of 8 attempts over about 28 hours.",
    "Messages carry svix-* headers on the Free plan; unbranded webhook-* headers start on Basic.",
    "If you don't use the portal, SDKs, or connectors, you're paying for a platform when you need a delivery API.",
  ],
  faq: [
    {
      question: "What is the best Svix alternative?",
      answer: `It depends on which part of Svix you'd replace. If your customers use its embeddable portal, Hookdeck Outpost and Webhook Admin both offer one. If you want to self-host, Svix's own server is MIT-licensed and Outpost is Apache-2.0, while Convoy and Hook0 publish their source under the Elastic License and SSPL. If you send plain HTTPS webhooks and want a flat monthly price, ${siteName} fits.`,
    },
    {
      question: "Is there a free alternative to Svix?",
      answer: `${siteName}'s free plan includes ${monthlyDeliveries(freePlan)} deliveries a month with ${freePlan.retention_days} days of history, and needs no card. Svix's own free tier includes 50,000 messages a month with 7 days of payload retention. Svix's open-source server and Hookdeck Outpost are also free to self-host, if you run the infrastructure.`,
    },
    {
      question: "How much does Svix cost compared with Cascadehook?",
      answer: `Svix Basic is $20 a month including 50,000 messages, then $0.0001 per message. At ${count(starter.limits.monthly_deliveries)} deliveries a month that's about ${svixBasic(starter.limits.monthly_deliveries)}, against ${monthlyPrice(starter)} for ${siteName} ${starter.name}. At ${count(growth.limits.monthly_deliveries)}, it's about ${svixBasic(growth.limits.monthly_deliveries)} against ${monthlyPrice(growth)}. Svix bills per message and ${siteName} per endpoint delivery, so the gap narrows when one event fans out to many endpoints.`,
    },
    {
      question: "Can I self-host Svix?",
      answer: `Yes. Svix publishes its webhook server under the MIT license, so you can run it on your own infrastructure along with its database and queue. ${siteName} is hosted only.`,
    },
    {
      question: "Do receivers need new verification code after switching from Svix?",
      answer: `Usually not. Svix's verification libraries accept both svix-* headers and the webhook-id, webhook-timestamp, and webhook-signature headers that ${siteName} sends, as does any Standard Webhooks library. Each endpoint gets a new signing secret, which your customers must swap in.`,
    },
  ],
  rows: [
    { label: "Hosting", ours: "Hosted", theirs: "Hosted, or self-host the MIT-licensed server" },
    { label: "Free tier", ours: ourFree, theirs: "50,000 messages a month, 7-day payload retention; no card" },
    { label: "Paid plans", ours: ourPlans, theirs: "$20 a month (Basic) including 50,000 messages, then $0.0001 per message; Professional from $490 a month", ahead: true },
    { label: atVolume(starter), ours: `${monthlyPrice(starter)} (${starter.name})`, theirs: `About ${svixBasic(starter.limits.monthly_deliveries)} (Basic)`, ahead: true },
    { label: atVolume(growth), ours: `${monthlyPrice(growth)} (${growth.name})`, theirs: `About ${svixBasic(growth.limits.monthly_deliveries)} (Basic)`, ahead: true },
    { label: "Retries", ours: ourRetries, theirs: "8 attempts over about 28 hours; custom schedules on Enterprise. Retries aren't billed", ahead: true },
    { label: "Signing", ours: "Standard Webhooks; the previous secret keeps signing for 5 minutes after a rotation", theirs: "Standard Webhooks, with verification libraries in each SDK language" },
    { label: "Delivery history", ours: ourHistory, theirs: "Payload retention: 7 days (Free), 30 (Basic), 90 (Professional)" },
    { label: "Customer portal", ours: "Not yet; manage endpoints through the API", theirs: "Embeddable portal on every plan; unbranded from Professional" },
    { label: "Official SDKs", ours: "None yet; REST API with an OpenAPI spec", theirs: "JavaScript, Python, Go, Java, Kotlin, Ruby, Rust, PHP, and C#" },
    { label: "Destinations", ours: "HTTPS endpoints", theirs: "HTTPS and polling endpoints; object storage from Professional; message brokers and databases on Enterprise" },
    { label: "Team members", ours: ourMembers, theirs: "Unlimited on every plan" },
    { label: "Uptime SLA", ours: "None published yet", theirs: "99.9% (Basic), 99.99% (Professional), 99.999% (Enterprise)" },
  ],
  tableNote: `${fanOut} ${siteName} counts one delivery per endpoint, and Svix bills per message.`,
  chooseThem: "Your customers should add and debug their own endpoints in a portal inside your product, you want an SDK in your language, or you need an uptime SLA, SOC 2 report, SSO, static IPs, or delivery to queues and object storage. Svix has all of these, and a long record in production.",
  chooseUs: `You manage endpoints from your own app, you send to HTTPS endpoints, and you want the bill to stay small while you grow. Safety checks are always on: every endpoint must answer a signed ownership challenge before it can be enabled, deliveries go only to public addresses, and redirects are never followed. Each attempt is recorded before it's sent, so a crash shows up in the log, and you can replay any delivery. You can also change the retry schedule on any plan. ${siteName} is young: there's no portal, SDK, or SLA yet.`,
  switching: [
    "Receivers keep their verification code. Both services sign with Standard Webhooks (webhook-id, webhook-timestamp, and webhook-signature headers), but each endpoint gets a new signing secret that your customers must swap in.",
    "Each receiver has to answer the ownership challenge once before its endpoint can be enabled. The verification guide in the docs shows the code.",
    `Svix groups endpoints by consumer application. ${siteName} has endpoints in a project, each subscribed to event types, so keep the mapping of endpoints to customers in your own database.`,
    "Publishing is one POST with an Idempotency-Key header, so retries from your own app never create duplicate events.",
  ],
  sources: [
    { label: "Svix pricing", href: "https://www.svix.com/pricing/" },
    { label: "Svix retry schedule", href: "https://docs.svix.com/retries" },
    { label: "Svix open-source server", href: "https://www.svix.com/open-source-webhook-service/" },
    { label: "Verifying Svix webhooks", href: "https://docs.svix.com/receiving/verifying-payloads/how" },
  ],
};

const hookdeck: Competitor = {
  slug: "hookdeck-alternative",
  name: "Hookdeck Outpost",
  linkLabel: "vs Hookdeck Outpost",
  owner: "Hookdeck",
  blurb: "Open source, delivers to queues and streams, and bills per event. Cascadehook has a flat price and longer history on small plans.",
  metaTitle: `Hookdeck Outpost Alternative: ${siteName} vs Hookdeck for Sending Webhooks`,
  title: "A Hookdeck Outpost alternative",
  description: `${siteName} vs Hookdeck Outpost for sending webhooks to your customers: pricing, retries, destinations, history, portals, and when Outpost is the better choice.`,
  note: `Hookdeck has two products. Event Gateway receives webhooks from services like Stripe and Shopify; Outpost sends webhooks to your customers. ${siteName} only does the second, so this page compares it with Outpost. If you need to receive webhooks, ${siteName} isn't a replacement for Event Gateway.`,
  summary: `Outpost is open source under Apache-2.0, runs managed or self-hosted, delivers to queues and streams as well as webhooks, and bills per event, which makes it very cheap at volume. ${siteName} is hosted only, sends to HTTPS endpoints, and charges a flat monthly price with longer history on its small plans. If you need queues, self-hosting, or the lowest cost per event, choose Outpost. If you want a fixed bill and strict defaults for plain webhooks, ${siteName} fits.`,
  rows: [
    { label: "Hosting", ours: "Hosted", theirs: "Managed by Hookdeck, or self-host the Apache-2.0 code" },
    { label: "Free tier", ours: ourFree, theirs: "First 50,000 events free on the managed service; self-hosting is free" },
    { label: "Pricing model", ours: `Flat monthly plans: ${ourPlans}`, theirs: "$10 per million events after the free 50,000, billed in 10,000-event chunks; Growth from $499 a month plus usage. Retries aren't billed" },
    { label: atVolume(starter), ours: `${monthlyPrice(starter)} (${starter.name})`, theirs: `About ${outpostStarter(starter.limits.monthly_deliveries)} (Starter)` },
    { label: atVolume(growth), ours: `${monthlyPrice(growth)} (${growth.name})`, theirs: `About ${outpostStarter(growth.limits.monthly_deliveries)} (Starter)` },
    { label: "Delivery history", ours: ourHistory, theirs: "7 days (Starter), 30 (Growth)", ahead: true },
    { label: "Retries", ours: ourRetries, theirs: "Up to 10 retries by default, with exponential backoff from a 30-second base; custom schedules supported" },
    { label: "Signing", ours: "Standard Webhooks; the previous secret keeps signing for 5 minutes after a rotation", theirs: "Standard Webhooks compatible, with secret rotation" },
    { label: "Destinations", ours: "HTTPS endpoints", theirs: "Webhooks, SQS, EventBridge, Kinesis, S3, Azure Service Bus, Pub/Sub, RabbitMQ, Kafka, Cloudflare Queues, and Event Gateway" },
    { label: "Customer portal", ours: "Not yet; manage endpoints through the API", theirs: "Embeddable tenant portal, or build your own on its API" },
    { label: "Official SDKs", ours: "None yet; REST API with an OpenAPI spec", theirs: "Go, Python, and TypeScript" },
    { label: "Team members", ours: ourMembers, theirs: "Unlimited seats" },
    { label: "Uptime SLA", ours: "None published yet", theirs: "99.99% (Growth), 99.999% (Enterprise)" },
  ],
  tableNote: `${fanOut} ${siteName} counts one delivery per endpoint, and Outpost one event per destination. Outpost figures assume the first 50,000 events are free each month; its pricing page doesn't say how often that applies.`,
  chooseThem: "You need to deliver to queues or streams such as SQS, Kafka, or Pub/Sub, you want to self-host open-source code, you want a tenant portal or SDKs, or you send a lot of events and want the lowest price per event.",
  chooseUs: `You send plain HTTPS webhooks and want a fixed monthly bill, with ${starter.retention_days} days of history from ${monthlyPrice(starter)} a month. Safety checks are always on: every endpoint must answer a signed ownership challenge before it can be enabled, deliveries go only to public addresses, and redirects are never followed. Each attempt is recorded before it's sent, and you can replay any delivery. ${siteName} is young: there's no portal, SDK, or SLA yet.`,
  switching: [
    "Receivers that verify Standard Webhooks signatures keep their code, but each endpoint gets a new signing secret that your customers must swap in.",
    "Each receiver has to answer the ownership challenge once before its endpoint can be enabled. The verification guide in the docs shows the code.",
    `Outpost groups destinations by tenant and routes them by topic. ${siteName} has endpoints in a project, each subscribed to event types, so keep the mapping of endpoints to customers in your own database.`,
    "Only HTTPS destinations can move over. Keep queue and stream destinations where they are.",
  ],
  sources: [
    { label: "Hookdeck Outpost pricing", href: "https://hookdeck.com/outpost/pricing" },
    { label: "Outpost overview", href: "https://hookdeck.com/docs/outpost/overview" },
    { label: "Outpost delivery and retries", href: "https://hookdeck.com/docs/outpost/features/event-delivery" },
    { label: "Outpost on GitHub", href: "https://github.com/hookdeck/outpost" },
  ],
};

const convoy: Competitor = {
  slug: "convoy-alternative",
  name: "Convoy",
  linkLabel: "vs Convoy",
  owner: "Convoy",
  blurb: "A self-hostable gateway for incoming and outgoing webhooks. Cascadehook is hosted only and starts at a tenth of Convoy Cloud's price.",
  metaTitle: `Convoy Alternative: ${siteName} vs Convoy for Sending Webhooks`,
  title: "A Convoy alternative",
  description: `${siteName} vs Convoy for sending webhooks: hosted pricing, free tiers, retries, signing, licensing, and when Convoy's gateway is the better choice.`,
  summary: `Convoy is a webhook gateway that both sends webhooks to your customers and receives them from providers. You can run it yourself under the Elastic License 2.0 or use Convoy Cloud, which starts at $99 a month. ${siteName} only sends, runs only as a hosted service, and starts at ${monthlyPrice(starter)} a month with a free plan. If you need one gateway for both directions, or to self-host, choose Convoy. If you only send webhooks and want a small bill, ${siteName} fits.`,
  rows: [
    { label: "Hosting", ours: "Hosted", theirs: "Convoy Cloud, or self-host the source-available code (Elastic License 2.0)" },
    { label: "Direction", ours: "Sending only", theirs: "Sending and receiving in one gateway" },
    { label: "Free tier", ours: ourFree, theirs: "Self-hosted Community edition is free for 1 user and 2 projects; Convoy Cloud has a 14-day trial", ahead: true },
    { label: "Paid plans", ours: ourPlans, theirs: "Cloud: $99 a month (Pro), $499 (Premium). Self-hosted Premium: $999 a month", ahead: true },
    { label: atVolume(starter), ours: `${monthlyPrice(starter)} (${starter.name})`, theirs: "$99 (Cloud Pro, priced by throughput: 25 events a second)", ahead: true },
    { label: atVolume(growth), ours: `${monthlyPrice(growth)} (${growth.name})`, theirs: "$99 (Cloud Pro)", ahead: true },
    { label: "Delivery history", ours: ourHistory, theirs: "7 days (Cloud Pro); custom on Premium", ahead: true },
    { label: "Retries", ours: ourRetries, theirs: "Linear or exponential backoff with jitter; attempts and interval set per project, and per subscription" },
    { label: "Signing", ours: "Standard Webhooks; the previous secret keeps signing for 5 minutes after a rotation", theirs: "Its own X-Convoy-Signature scheme, with header, encoding, and hash set per project; simple and timestamped signatures" },
    { label: "Customer portal", ours: "Not yet; manage endpoints through the API", theirs: "Embeddable customer dashboard and Portal Links" },
    { label: "Official SDKs", ours: "None yet; REST API with an OpenAPI spec", theirs: "Go, Python, JavaScript, Ruby, PHP, and Java" },
    { label: "Uptime SLA", ours: "None published yet", theirs: "99.99% (Cloud Pro), 99.999% (Cloud Premium)" },
  ],
  tableNote: "Convoy Cloud plans are priced by throughput, not monthly volume.",
  chooseThem: "You want one gateway for incoming and outgoing webhooks, you need to self-host, or you want circuit breaking, JavaScript transforms, per-endpoint rate limits, static IPs, or an embeddable customer dashboard. Convoy has all of these, and an uptime SLA on Cloud.",
  chooseUs: `You only send webhooks and want a hosted service with a free plan and a bill that starts at ${monthlyPrice(starter)} a month. Signatures follow Standard Webhooks, so receivers can use any Standard Webhooks library. Safety checks are always on: every endpoint must answer a signed ownership challenge before it can be enabled, deliveries go only to public addresses, and redirects are never followed. ${siteName} is young: there's no portal, SDK, or SLA yet.`,
  switching: [
    "Receivers have to change their verification code: Convoy signs with X-Convoy-Signature, and Cascadehook signs with Standard Webhooks headers. Give your customers notice and the new secret for each endpoint.",
    "Each receiver has to answer the ownership challenge once before its endpoint can be enabled. The verification guide in the docs shows the code.",
    `Convoy subscriptions route events to endpoints. In ${siteName}, each endpoint subscribes to event types directly, so keep the mapping of endpoints to customers in your own database.`,
    "Keep receiving webhooks in Convoy or your own code. Cascadehook only sends.",
  ],
  sources: [
    { label: "Convoy pricing", href: "https://getconvoy.io/pricing" },
    { label: "Convoy on GitHub", href: "https://github.com/frain-dev/convoy" },
    { label: "Convoy signatures", href: "https://www.getconvoy.io/docs/product-manual/signatures" },
    { label: "Convoy retry schedule", href: "https://www.getconvoy.io/docs/glossary/retry-schedule" },
  ],
};

const hook0: Competitor = {
  slug: "hook0-alternative",
  name: "Hook0",
  linkLabel: "vs Hook0",
  owner: "Hook0",
  blurb: "EU-hosted and self-hostable, with an 8-day retry window and many SDKs. Cascadehook's paid plans start at a fraction of Hook0's.",
  metaTitle: `Hook0 Alternative: ${siteName} vs Hook0 for Sending Webhooks`,
  title: "A Hook0 alternative",
  description: `${siteName} vs Hook0 for sending webhooks: pricing at 100,000 and 500,000 deliveries, free tiers, retries, signing, SDKs, and when Hook0 is the better choice.`,
  summary: `Hook0 runs its cloud in the EU, lets you self-host the server under SSPL-1.0, retries for about 8 days, and has eleven official SDKs. Its paid cloud plans start at €59 a month. ${siteName} is hosted only and starts at ${monthlyPrice(starter)} a month for ${monthlyDeliveries(starter)} deliveries. If you need EU hosting, self-hosting, SDKs, or a long retry window, choose Hook0. If you want a smaller bill and Standard Webhooks signatures, ${siteName} fits.`,
  rows: [
    { label: "Hosting", ours: "Hosted", theirs: "Hook0 Cloud, hosted in France by default, or self-host the server (SSPL-1.0)" },
    { label: "Free tier", ours: ourFree, theirs: "100 events a day; extra events are blocked; 7-day retention", ahead: true },
    { label: "Paid plans", ours: ourPlans, theirs: "€59 a month (Startup, up to 30,000 events a day), €190 (Pro, up to 100,000 a day), excluding VAT; overage billed per event", ahead: true },
    { label: atVolume(starter), ours: `${monthlyPrice(starter)} (${starter.name})`, theirs: "€59 (Startup)", ahead: true },
    { label: atVolume(growth), ours: `${monthlyPrice(growth)} (${growth.name})`, theirs: "€59 (Startup)", ahead: true },
    { label: "Delivery history", ours: ourHistory, theirs: "7 days (Developer), 14 (Startup), 30 (Pro)" },
    { label: "Retries", ours: ourRetries, theirs: "Up to 24 retries over about 8 days by default, on a fixed schedule from 3 seconds to 10 hours apart" },
    { label: "Signing", ours: "Standard Webhooks; the previous secret keeps signing for 5 minutes after a rotation", theirs: "Its own X-Hook0-Signature header: HMAC-SHA256 over a timestamp, selected headers, and the body" },
    { label: "Delivery safety", ours: "Connects only to public IP addresses and never follows redirects", theirs: "Blocks private targets, pins the resolved IP, and doesn't follow redirects" },
    { label: "Official SDKs", ours: "None yet; REST API with an OpenAPI spec", theirs: "Eleven, including JavaScript, Python, Go, Rust, Ruby, PHP, Java, Kotlin, and C#" },
    { label: "Team members", ours: ourMembers, theirs: "1 (Developer), 25 (Startup), unlimited (Pro)" },
  ],
  tableNote: "Assumes one endpoint per event. Hook0 counts each event once, however many subscriptions receive it, and its quotas are per day.",
  chooseThem: "You want your data in the EU, you need to self-host, you want an SDK in your language, or you want failed deliveries retried for about 8 days. Hook0 also keeps delivering above your quota and bills the overage, so a traffic spike still goes out.",
  chooseUs: `You want a smaller bill: ${monthlyPrice(starter)} a month for ${monthlyDeliveries(starter)} deliveries and ${monthlyPrice(growth)} for ${monthlyDeliveries(growth)}, against €59 for Hook0's first paid plan. Signatures follow Standard Webhooks, so receivers can use any Standard Webhooks library. Every endpoint must answer a signed ownership challenge before it can be enabled, and each attempt is recorded before it's sent. ${siteName} is young: there's no portal, SDK, or SLA yet.`,
  switching: [
    "Receivers have to change their verification code: Hook0 signs with X-Hook0-Signature, and Cascadehook signs with Standard Webhooks headers. Give your customers notice and the new secret for each endpoint.",
    "Each receiver has to answer the ownership challenge once before its endpoint can be enabled. The verification guide in the docs shows the code.",
    `Hook0 routes events through applications and subscriptions. In ${siteName}, each endpoint subscribes to event types directly, so keep the mapping of endpoints to customers in your own database.`,
    "Hook0's quotas are per day and Cascadehook's are per month, so check your monthly total against the plans.",
  ],
  sources: [
    { label: "Hook0 pricing", href: "https://www.hook0.com/pricing" },
    { label: "Hook0 security model", href: "https://documentation.hook0.com/explanation/security-model" },
    { label: "Hook0 retry logic", href: "https://documentation.hook0.com/explanation/webhook-retry-logic" },
    { label: "Hook0 SDKs", href: "https://documentation.hook0.com/reference/sdk" },
  ],
};

const webhookAdmin: Competitor = {
  slug: "webhook-admin-alternative",
  name: "Webhook Admin",
  linkLabel: "vs Webhook Admin",
  owner: "Webhook Admin",
  blurb: "A hosted Standard Webhooks service with a 50,000-message free tier, a customer portal from $20, and inbound webhooks.",
  metaTitle: `Webhook Admin Alternative: ${siteName} vs Webhook Admin`,
  title: "A Webhook Admin alternative",
  description: `${siteName} vs Webhook Admin for sending webhooks: free tiers, pricing at 100,000 and 500,000 deliveries, retries, portals, and when Webhook Admin is the better choice.`,
  summary: `Webhook Admin is a hosted service that signs with Standard Webhooks, like ${siteName}. It gives more away: 50,000 free messages a month, then $20 a month for 500,000 with a customer portal, a static IP, and 30 days of logs. It also receives webhooks from services like Stripe and Shopify. ${siteName} costs less between 50,000 and 100,000 deliveries a month and requires a signed ownership check for every endpoint, but has no portal yet. If you need those features, choose Webhook Admin.`,
  rows: [
    { label: "Hosting", ours: "Hosted", theirs: "Hosted, operated from Japan; self-hosting on Enterprise request" },
    { label: "Direction", ours: "Sending only", theirs: "Sending, plus receiving from Stripe, Shopify, GitHub, and others" },
    { label: "Free tier", ours: ourFree, theirs: "50,000 messages a month, 7-day logs, up to 3 members" },
    { label: "Paid plans", ours: ourPlans, theirs: "$20 a month for 500,000 messages (Starter), $199 for 5 million (Pro); overage $2 per 100,000, or stop at the limit" },
    { label: atVolume(starter), ours: `${monthlyPrice(starter)} (${starter.name})`, theirs: "$20 (Starter)", ahead: true },
    { label: atVolume(growth), ours: `${monthlyPrice(growth)} (${growth.name})`, theirs: "$20 (Starter)" },
    { label: "Delivery history", ours: ourHistory, theirs: "7 days (Free), 30 (Starter), 90 (Pro)" },
    { label: "Retries", ours: ourRetries, theirs: "8 attempts over about 28 hours by default; count and interval set per endpoint" },
    { label: "Signing", ours: "Standard Webhooks; the previous secret keeps signing for 5 minutes after a rotation", theirs: "Standard Webhooks; you can bring the whsec_ secret you use today" },
    { label: "Response timeout", ours: "30 seconds", theirs: "15 seconds" },
    { label: "Customer portal", ours: "Not yet; manage endpoints through the API", theirs: "Embeddable portal from Starter" },
    { label: "Official SDKs", ours: "None yet; REST API with an OpenAPI spec", theirs: "Node.js, Python, PHP, Ruby, and Go, plus an MCP server for AI agents" },
    { label: "Team members", ours: ourMembers, theirs: "Up to 3 (Free), unlimited from Starter" },
    { label: "Static IP", ours: "Not yet", theirs: "From Starter" },
  ],
  tableNote: `${fanOut} ${siteName} counts one delivery per endpoint, and Webhook Admin bills per message. Retries are free on both.`,
  chooseThem: "You send fewer than 50,000 or more than 100,000 messages a month, you want a customer portal, a static IP, or unlimited team members, or you also need to receive webhooks from other services. Because you can bring your current signing secret, receivers don't have to change anything when you move.",
  chooseUs: `You send between 50,000 and 100,000 deliveries a month, where ${siteName} costs ${monthlyPrice(starter)} against $20. Receivers get 30 seconds to respond instead of 15. Every endpoint must answer a signed ownership challenge before it can be enabled, each attempt is recorded before it's sent, and you can spread retries across a window of up to ${deliveryLimits.windowHours} hours. ${siteName} is young: there's no portal, SDK, or SLA yet.`,
  switching: [
    "Receivers keep their verification code, since both services sign with Standard Webhooks headers. Each endpoint gets a new signing secret here, so your customers must swap it in.",
    "Each receiver has to answer the ownership challenge once before its endpoint can be enabled. The verification guide in the docs shows the code.",
    `Webhook Admin groups endpoints by customer. In ${siteName}, endpoints live in a project and subscribe to event types, so keep the mapping of endpoints to customers in your own database.`,
    "Keep receiving inbound webhooks in Webhook Admin or your own code. Cascadehook only sends.",
  ],
  sources: [
    { label: "Webhook Admin features and pricing", href: "https://webhookadmin.com/en/" },
    { label: "Webhook Admin docs", href: "https://webhookadmin.com/en/docs" },
  ],
};

const build: Competitor = {
  slug: "build-webhooks-yourself",
  name: "Build it yourself",
  linkLabel: "vs building it yourself",
  blurb: "What reliable webhook delivery takes to build and run, and when building it is the right call.",
  metaTitle: `Build vs Buy Webhooks: Building Webhook Delivery Yourself vs ${siteName}`,
  title: "Build webhook delivery yourself, or use a service?",
  description: "What it takes to build reliable webhook delivery: a durable queue, retries, signing and rotation, SSRF protection, attempt logs, replay, and endpoint verification. When building makes sense.",
  summary: `A first version of webhooks is one HTTP request after a database write. A version your customers can rely on needs a durable queue, retries, signing with secret rotation, SSRF protection, an attempt log, replay, and endpoint verification, plus someone to own it all. Build it if webhooks are core to your product and you have a team to keep it running. Otherwise ${siteName} covers the list, free up to ${monthlyDeliveries(freePlan)} deliveries a month and ${monthlyPrice(starter)} a month after that.`,
  rows: [
    { label: "Durable queue", ours: "Built in. An event and its deliveries are stored in one transaction", theirs: "A job queue such as Sidekiq, BullMQ, or SQS with workers, which you run and monitor" },
    { label: "Retries", ours: ourRetries, theirs: "Backoff with jitter, and rules for which responses count as failures" },
    { label: "Signing", ours: "Standard Webhooks, with secrets encrypted at rest and a 5-minute overlap during rotation", theirs: "HMAC signing, secret storage, and rotation that doesn't break receivers" },
    { label: "SSRF protection", ours: "Connects only to public IP addresses and never follows redirects", theirs: "Block private addresses, check again after DNS resolution, and never follow redirects" },
    { label: "Timeouts", ours: "30 seconds per attempt; at most 4 KiB of each response is read", theirs: "Timeouts and response size limits, so slow endpoints can't tie up workers" },
    { label: "Idempotent publishing", ours: "An Idempotency-Key is required, and repeats within 24 hours return the original event", theirs: "Deduplication, so retries from your own app don't create duplicate events" },
    { label: "Attempt log and replay", ours: `Every attempt is recorded before it's sent and kept for ${ourHistory}; replay any delivery`, theirs: "A log of every attempt, and a way to replay deliveries when a customer asks" },
    { label: "Endpoint verification", ours: "Every endpoint answers a signed ownership challenge before it can be enabled", theirs: "A check that customers control the hosts they point your webhooks at" },
    { label: "Alerts", ours: "Email and dashboard notices when an endpoint's deliveries fail, and when it recovers", theirs: "Monitoring and alerts on failure rates" },
    { label: "Cost", ours: `Free up to ${monthlyDeliveries(freePlan)} deliveries a month; ${ourPlans}`, theirs: "Engineering time to build, then on-call and maintenance for as long as you send webhooks" },
  ],
  tableNote: "",
  chooseThemTitle: "Build it yourself if",
  chooseThem: "Webhooks are core to your product and you have a team to own them for the long run, you need delivery behavior no service offers, or event data can't leave your own infrastructure.",
  chooseUs: `You'd rather spend the time on your product. ${siteName} handles the whole list above, keeps every attempt for inspection and replay, and costs nothing until you pass ${monthlyDeliveries(freePlan)} deliveries a month. It's young: there's no customer portal, SDK, or SLA yet, and it delivers only to HTTPS endpoints.`,
  switchingTitle: "Moving from your own system",
  switching: [
    "Move customers over one endpoint at a time: create the endpoint, have its receiver answer the ownership challenge, enable it, then stop sending to that URL from your own system.",
    "Receivers verify Standard Webhooks signatures. If they verify a different scheme today, give your customers notice and the new secret.",
    "Use your own event ID as the Idempotency-Key, so a retried publish never sends an event twice.",
    "Keep the mapping of endpoints to customers in your own database.",
  ],
  sources: [],
};

export const competitors: Competitor[] = [svix, hookdeck, convoy, hook0, webhookAdmin, build];
export const competitorPath = (competitor: Competitor) => `/compare/${competitor.slug}`;
export const findCompetitor = (slug: string) => competitors.find((competitor) => competitor.slug === slug);

export function competitorTrademark(competitor: Competitor) {
  const { owner } = competitor;
  return owner ? `${owner} is a trademark of its owner. ${siteName} isn't affiliated with or endorsed by ${owner}.` : "";
}

export const competitorLabel = (competitor: Competitor) => `${siteName} ${competitor.linkLabel}`;
export const chooseThemTitle = (competitor: Competitor) => competitor.chooseThemTitle ?? `Choose ${competitor.name} if`;
export const switchingTitle = (competitor: Competitor) => competitor.switchingTitle ?? `Switching from ${competitor.name}`;
export const reasonsTitle = (competitor: Competitor) => `Why look for a ${competitor.name} alternative`;
export const othersTitle = (competitor: Competitor) => (competitor.owner ? `Other ${competitor.name} alternatives` : "Other options");

export function tableFootnote(competitor: Competitor) {
  return [
    competitor.tableNote,
    competitor.rows.some((row) => row.ahead) && `Bold marks where ${siteName} comes out ahead.`,
    competitor.owner && `Checked against ${competitor.name}'s documentation and pricing pages on ${competitor.checked ?? competitorsChecked}.`,
  ].filter(Boolean).join(" ");
}
