import type { Metadata } from "next";
import { DocsLink } from "@/components/docs-link";
import { pageMetadata, statusURL } from "@/lib/site";
import { supportEmail } from "@/lib/support";
import { prose } from "@/components/styles";

export const metadata: Metadata = pageMetadata({
  path: "/support",
  title: "Support",
  description: "Contact Cascadehook support for help with setup, your account, or a failed webhook delivery. See which IDs to include and where to check service status.",
});

export default function Page() {
  return (
    <article className={prose}>
      <p data-ui="landing-eyebrow" className="text-accent text-[13px] leading-[1.6]">Support</p>
      <h1>How can we help?</h1>
      <p>Questions about setup, your account, or a delivery?</p>
      <a className="inline-block mt-5 mb-2 text-foreground text-[clamp(19px,3vw,28px)] wrap-anywhere" href={"mailto:" + supportEmail}>{supportEmail}</a>
      <p>Include your organization or project ID and the event or delivery ID when relevant. Leave API keys, signing secrets, passwords, and sensitive payloads out of your message.</p>
      <h2>Service status</h2>
      <p>Live uptime and incident history for the website, delivery API, docs, and webhook tester are at <a href={statusURL}>status.cascadehook.com</a>. Check it first if the dashboard or deliveries seem down.</p>
      <h2>Integration help</h2>
      <p>The <DocsLink path="/docs/quickstart">quickstart</DocsLink> walks through your first delivery. For an unsuccessful attempt, start with the <DocsLink path="/docs/troubleshooting">troubleshooting guide</DocsLink>.</p>
      <h2>What to expect</h2>
      <p>Support is provided by an independent developer. We do not currently offer 24/7 support or a guaranteed response time.</p>
    </article>
  );
}
