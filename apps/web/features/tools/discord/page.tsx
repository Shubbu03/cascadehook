import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { FaqList, faqStructuredData } from "@/components/marketing/faq-list";
import { breadcrumbList, pageMetadata, siteName } from "@/lib/site";
import type { DiscordWebhookTesterContent } from "../content/discord-webhook-tester";
import { ReferenceTabs } from "../reference-tabs";
import { ProductCallout, prose, RelatedTools, ToolHeader, toolApplication } from "../tool-page-parts";
import { DiscordWebhookTester } from "./tester";

export function discordWebhookTesterMetadata(content: DiscordWebhookTesterContent): Metadata {
  return pageMetadata({ path: content.path, title: content.metaTitle, description: content.description, markdown: true });
}

export function DiscordWebhookTesterPage({ content }: { content: DiscordWebhookTesterContent }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      toolApplication({ name: content.metaTitle, path: content.path, description: content.description }),
      breadcrumbList([{ name: "Tools", path: "/tools" }, { name: content.title, path: content.path }]),
      faqStructuredData(content.faq),
    ],
  };

  return (
    <div>
      <JsonLd data={structuredData} />
      <ToolHeader title={content.title} intro={content.intro} />

      <section aria-label="Discord webhook tester" className="mt-8">
        <DiscordWebhookTester />
      </section>

      <section aria-label="Reference" className="mt-14">
        <ReferenceTabs
          label="Reference"
          tabs={[
            { id: "guide", label: "Guide", content: <div className={prose}>{content.guide}</div> },
            { id: "errors", label: "Discord errors", content: <div className={prose}>{content.errors}</div> },
            { id: "limits", label: "How it works", content: <div className={prose}>{content.limits}</div> },
            { id: "faq", label: "FAQ", content: <FaqList items={content.faq} /> },
          ]}
        />
      </section>

      <ProductCallout />

      <RelatedTools current={content.path} />

      <p className="mt-10 text-muted text-[12px] leading-[1.6]">
        {content.trademark.name} is a trademark of {content.trademark.owner.replace(/\.$/, "")}. {siteName} isn&apos;t affiliated with or endorsed by {content.trademark.name}.
      </p>
    </div>
  );
}
