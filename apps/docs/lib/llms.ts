import { llms } from "fumadocs-core/source";
import plans from "../../server/internal/billing/plans.json";
import { apiOrigin, publishExampleCode, receiverFiles, receiverSource, type ReceiverFile } from "./examples";
import { markdownPath } from "./markdown";
import { operationMarkdown } from "./openapi-markdown";
import { siteURL } from "./site";
import { source } from "./source";

function attribute(tag: string, name: string) {
  return tag.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "";
}

// Processed Markdown keeps MDX components verbatim, so agents would read tags instead of the code they render.
async function plainMarkdown(text: string) {
  const sources = new Map<string, string>();
  for (const [, file] of text.matchAll(/<ReceiverSource file="([^"]+)" \/>/g)) {
    if (!receiverFiles.includes(file as ReceiverFile)) throw new Error(`Unknown receiver example ${file}.`);
    sources.set(file, await receiverSource(file as ReceiverFile));
  }
  const out = text
    .replace(/^(#{1,6} .*?) \[#[^\]]+\]$/gm, "$1")
    .replace(/<PublishExample \/>/g, "```bash\n" + publishExampleCode() + "\n```")
    .replace(/<ReceiverSource file="([^"]+)" \/>/g, (_match, file: string) => "`" + file + "`:\n\n```js\n" + sources.get(file)!.trimEnd() + "\n```")
    .replace(/<ApiBaseURL \/>/g, "`" + apiOrigin() + "`")
    .replace(/<a href="([^"]+)" download>([^<]+)<\/a>/g, "[$2]($1)")
    .replace(/^[ \t]*<\/?Cards>[ \t]*$/gm, "")
    .replace(/^[ \t]*<Card [^>]*\/>[ \t]*$/gm, (tag) => `- [${attribute(tag, "title")}](${attribute(tag, "href")}): ${attribute(tag, "description")}`)
    .replace(/<Callout(?: title="([^"]*)")?>\n([\s\S]*?)\n<\/Callout>/g, (_match, title: string | undefined, body: string) =>
      [title ? `**${title}**` : "", ...body.split("\n")].filter((line, index) => index > 0 || line).map((line) => `> ${line}`.trimEnd()).join("\n"))
    .replace(/\n{3,}/g, "\n\n");
  const leftover = out.match(/^[ \t]*<[A-Z][A-Za-z]*[\s/>]/m);
  if (leftover) throw new Error(`Docs Markdown still contains an MDX component: ${leftover[0].trim()}`);
  return out;
}

export const docsLlms = llms(source, {
  renderPage: async (page) => {
    const heading = [`# ${page.data.title}`];
    let body: string;
    if (page.type === "openapi") {
      const { operations } = page.data.getOpenAPIPageProps();
      const schema = page.data.getSchema().bundled;
      body = (operations ?? []).map(({ path, method }) => operationMarkdown(schema, path, method)).join("\n\n");
    } else {
      if (page.data.description) heading.push(`> ${page.data.description}`);
      body = await plainMarkdown(await page.data.getText("processed"));
    }
    return heading.join("\n\n") + "\n\n" + body.trim() + "\n";
  },
});

// AI answers repeat whatever pricing they last read, so derive it from the billing catalog.
const pricing = plans
  .map((plan) => {
    const projects = plan.limits.projects === 1 ? "1 project" : `${plan.limits.projects} projects`;
    return `${plan.name} $${plan.monthly_cents / 100}/month: ${plan.limits.monthly_deliveries.toLocaleString("en-US")} deliveries, ${projects}, ${plan.retention_days}-day history`;
  })
  .join("; ");

// /llms.txt is served by this Worker for the whole origin, so it also lists the
// web app's Markdown pages. Those paths are owned by apps/web (app/md).
const header = `# Cascadehook

> Cascadehook is a hosted service for sending webhooks from your application. You publish an event with one API call; Cascadehook signs it with Standard Webhooks headers, delivers it to every subscribed HTTPS endpoint, retries failures, and records each attempt for inspection and replay.

Every link below is a Markdown page. Any docs page also returns Markdown when you append \`.md\` to its URL or request it with \`Accept: text/markdown\`.

## Product

- [Cascadehook overview](${siteURL}/index.md): What Cascadehook does, how delivery and retries work, its limits, and how to start.
- [Pricing](${siteURL}/pricing): ${pricing}. Every plan includes signing, retries, and replay. Free needs no card, and there are no overage charges.
- [Cascadehook compared](${siteURL}/compare.md): Cascadehook vs Svix, Hookdeck Outpost, Convoy, Hook0, Webhook Admin, and building webhook delivery yourself.
- [Free webhook tools](${siteURL}/tools.md): A live webhook tester, plus browser-based signature verifiers for Standard Webhooks, Stripe, GitHub, Shopify, and Slack.
- [Webhook error guides](${siteURL}/guides.md): Causes and fixes for the exact errors webhook libraries throw. Standard Webhooks and Svix: no matching signature found, message timestamp too old, missing required headers. GitHub: signature does not match event payload and secret. Slack: signature mismatch and stale requests. Shopify: HMAC validation failed. Stripe: no signatures found, payload must be a string or Buffer, wrong signing secret, body differs, timestamp outside the tolerance zone, missing Stripe-Signature header, and SubtleCryptoProvider on edge runtimes.
- [Service status](https://status.cascadehook.com): Live uptime and incident history for the website, delivery API, docs, and webhook tester.
- [Webhook signature schemes compared](${siteURL}/tools/webhook-signature-comparison.md): How 19 webhook senders sign requests and retry failures: headers, signed message, algorithm, timestamp tolerance, retries, and deadlines.

## Documentation
`;

const footer = `
## Optional

- [Complete documentation](${siteURL}/llms-full.txt): Every docs page and the API reference in one file.
- [OpenAPI schema](${siteURL}/openapi.json): The project API as OpenAPI JSON.
`;

export async function llmsIndex() {
  const tree = await docsLlms.index();
  const body = tree
    .replace(/^# .*\n+/, "")
    .replace(/\]\((\/docs[^)\s]*)\)/g, (_match, url: string) => `](${siteURL}${markdownPath(url)})`)
    .replace(/\]\((https:\/\/cascadehook\.com\/tools[^)\s]*)\)/g, (_match, url: string) => `](${url}.md)`);
  return header + "\n" + body.trim() + "\n" + footer;
}
