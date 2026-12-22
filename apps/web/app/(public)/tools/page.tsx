import { ArrowRightIcon, TableIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { guideGroups } from "@/features/guides/content";
import { guidePath, guidesPath } from "@/features/guides/guide-page";
import { ToolIcon } from "@/features/tools/tool-icon";
import { references, tools } from "@/features/tools/catalog";
import { ProductCallout } from "@/features/tools/tool-page-parts";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  path: "/tools",
  title: "Free Webhook Tools",
  description: "Free webhook tools: a live webhook tester, a Discord webhook tester, and signature verifiers for Standard Webhooks, Stripe, GitHub, Shopify, and Slack.",
  markdown: true,
});

export default function Page() {
  return (
    <div>
      <header className="max-w-185">
        <p data-ui="landing-eyebrow" className="text-accent text-[13px] leading-[1.6]">Free tools</p>
        <h1 className="mt-2 text-[clamp(30px,3.6vw,42px)] font-medium leading-[1.15] tracking-[-.04em]">Webhook tools</h1>
        <p className="mt-3 text-muted text-[15px] leading-[1.8]">Small, free utilities for debugging webhooks. No sign-up, and signature checks run in your browser, so secrets you paste never leave it.</p>
      </header>
      <ul className="mt-8 grid grid-cols-3 gap-5 max-[68.75rem]:grid-cols-2 max-[53.125rem]:grid-cols-1">
        {tools.map((tool) => (
          <li key={tool.href}>
            <Link
              href={tool.href}
              className="group flex h-full flex-col rounded-[14px] border border-solid border-border bg-surface p-6 transition-colors duration-150 hover:border-input-border hover:bg-surface-hover focus-visible:border-accent max-[37.5rem]:p-5 motion-reduce:transition-none"
            >
              <span className="flex size-11 items-center justify-center rounded-[10px] bg-accent-subtle text-accent">
                <ToolIcon icon={tool.icon} />
              </span>
              <h2 className="mt-5 text-[19px] font-medium leading-[1.35] tracking-[-.015em]">{tool.title}</h2>
              <p className="mt-2 text-muted text-[14px] leading-[1.75]">{tool.description}</p>
              <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Tags">
                {tool.tags.map((tag) => (
                  <li key={tag} className="rounded-full border border-solid border-border px-2.5 py-0.5 text-muted text-[11px] leading-[1.6]">{tag}</li>
                ))}
              </ul>
              <span className="mt-auto inline-flex items-center gap-2 pt-6 text-[13px] font-medium text-accent">
                Open tool
                <ArrowRightIcon size={15} aria-hidden="true" className="motion-safe:transition-transform motion-safe:duration-180 group-hover:translate-x-0.75 group-focus-visible:translate-x-0.75" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="reference-heading" className="mt-12">
        <h2 id="reference-heading" className="text-[13px] font-medium text-muted">Reference</h2>
        <ul className="mt-3 grid grid-cols-3 gap-5 max-[68.75rem]:grid-cols-2 max-[53.125rem]:grid-cols-1">
          {references.map((reference) => (
            <li key={reference.href}>
              <Link
                href={reference.href}
                className="group flex h-full items-start gap-4 rounded-[14px] border border-solid border-border p-5 transition-colors duration-150 hover:border-input-border hover:bg-surface-hover focus-visible:border-accent motion-reduce:transition-none"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-accent-subtle text-accent">
                  <TableIcon size={20} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[16px] font-medium leading-[1.4]">{reference.title}</span>
                  <span className="mt-1.5 block text-muted text-[13px] leading-[1.7]">{reference.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="guides-heading" className="mt-12">
        <h2 id="guides-heading" className="text-[13px] font-medium text-muted">Webhook error guides</h2>
        <div className="mt-3 grid grid-cols-2 gap-x-8 gap-y-6 max-[53.125rem]:grid-cols-1">
          {guideGroups.map((group) => (
            <div key={group.id}>
              <h3 className="text-[14px] font-medium">{group.label}</h3>
              <ul className="mt-1.5 grid gap-y-2">
                {group.guides.map((guide) => (
                  <li key={guide.slug}>
                    <Link href={guidePath(guide)} className="text-[14px] leading-[1.7] text-foreground underline decoration-input-border underline-offset-[3px] wrap-anywhere hover:decoration-current">{guide.shortTitle}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <Link href={guidesPath} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[13px] font-medium text-accent hover:underline hover:underline-offset-4">
          All guides <ArrowRightIcon size={15} aria-hidden="true" />
        </Link>
      </section>
      <ProductCallout />
    </div>
  );
}
