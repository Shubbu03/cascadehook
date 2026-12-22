import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { guideGroups } from "@/features/guides/content";
import { guidePath, guidesPath } from "@/features/guides/guide-page";
import { ToolIcon } from "@/features/tools/tool-icon";
import { ProductCallout } from "@/features/tools/tool-page-parts";
import { pageMetadata, siteURL } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: guidesPath,
  title: "Webhook Error Guides",
  description: "Fixes for the exact errors webhook libraries throw with Stripe, Standard Webhooks, Svix, GitHub, Slack and Shopify: signature mismatches, wrong secrets, stale timestamps.",
  markdown: true,
});

export default function Page() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Webhook error guides",
    itemListElement: guideGroups.flatMap((group) => group.guides).map((guide, index) => ({ "@type": "ListItem", position: index + 1, url: siteURL + guidePath(guide), name: guide.shortTitle })),
  };

  return (
    <div>
      <JsonLd data={structuredData} />
      <header className="max-w-185">
        <p data-ui="landing-eyebrow" className="text-accent text-[13px] leading-[1.6]">Guides</p>
        <h1 className="mt-2 text-[clamp(30px,3.6vw,42px)] font-medium leading-[1.15] tracking-[-.04em]">Webhook error guides</h1>
        <p className="mt-3 text-muted text-[15px] leading-[1.8]">
          The exact errors webhook libraries throw, what causes each one, and working code to fix it in your framework. When you&apos;d rather check the inputs directly, the{" "}
          <Link href="/tools" className="text-foreground underline underline-offset-[3px]">free verifiers</Link> tell you which one is wrong.
        </p>
        <p className="mt-3 text-muted text-[13px] leading-[1.7]">
          Using an AI assistant? Every guide has a Markdown copy: add <code className="font-mono text-[12.5px] text-foreground">.md</code> to its URL, or point your agent at{" "}
          <a href={`${guidesPath}.md`} className="font-mono text-[12.5px] text-foreground underline underline-offset-[3px]">{siteURL.replace(/^https?:\/\//, "")}{guidesPath}.md</a>.
        </p>
      </header>

      {guideGroups.map((group) => (
        <section key={group.id} aria-labelledby={`${group.id}-heading`} className="mt-10">
          <h2 id={`${group.id}-heading`} className="flex items-center gap-2.5 text-[19px] font-medium tracking-[-.015em]">
            <span className="flex size-8 items-center justify-center rounded-[8px] bg-accent-subtle text-accent"><ToolIcon icon={group.icon} size={18} /></span>
            {group.label}
          </h2>
          <ul className="mt-5 grid grid-cols-2 gap-4 max-[53.125rem]:grid-cols-1">
            {group.guides.map((guide) => (
              <li key={guide.slug}>
                <Link
                  href={guidePath(guide)}
                  className="group flex h-full flex-col rounded-[14px] border border-solid border-border p-5 transition-colors duration-150 hover:border-input-border hover:bg-surface-hover focus-visible:border-accent motion-reduce:transition-none"
                >
                  <span className="font-mono text-[13px] leading-[1.6] text-foreground wrap-anywhere">{guide.shortTitle}</span>
                  <span className="mt-2 block text-muted text-[13px] leading-[1.7]">{guide.description}</span>
                  <span className="mt-auto inline-flex items-center gap-2 pt-4 text-[13px] font-medium text-accent">
                    Read the fix
                    <ArrowRightIcon size={15} aria-hidden="true" className="motion-safe:transition-transform motion-safe:duration-180 group-hover:translate-x-0.75 group-focus-visible:translate-x-0.75" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <ProductCallout />
    </div>
  );
}
