import { ArrowRightIcon, StripeLogoIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { guides } from "@/features/guides/content";
import { guidePath, guidesPath } from "@/features/guides/guide-page";
import { ProductCallout } from "@/features/tools/tool-page-parts";
import { pageMetadata, siteURL } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: guidesPath,
  title: "Webhook Error Guides",
  description: "Fixes for the exact errors webhook libraries throw: Stripe signature mismatches, raw body problems, wrong signing secrets, stale timestamps, and edge runtimes.",
  markdown: true,
});

const stripeGuides = guides.filter((guide) => guide.provider === "stripe");

export default function Page() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Stripe webhook error guides",
    itemListElement: stripeGuides.map((guide, index) => ({ "@type": "ListItem", position: index + 1, url: siteURL + guidePath(guide), name: guide.shortTitle })),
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

      <section aria-labelledby="stripe-heading" className="mt-10">
        <h2 id="stripe-heading" className="flex items-center gap-2.5 text-[19px] font-medium tracking-[-.015em]">
          <span className="flex size-8 items-center justify-center rounded-[8px] bg-accent-subtle text-accent"><StripeLogoIcon size={18} weight="fill" aria-hidden="true" /></span>
          Stripe webhooks
        </h2>
        <ul className="mt-5 grid grid-cols-2 gap-4 max-[53.125rem]:grid-cols-1">
          {stripeGuides.map((guide) => (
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

      <ProductCallout />
    </div>
  );
}
