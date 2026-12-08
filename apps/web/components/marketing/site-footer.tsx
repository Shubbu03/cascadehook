import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand";
import { DocsLink } from "@/components/docs-link";
import { competitorPath, competitors } from "@/features/marketing/compare/competitors";
import { statusURL } from "@/lib/site";
import { supportEmail } from "@/lib/support";
import { DeliveryStreams } from "./delivery-streams";
import { FooterWordmark } from "./footer-wordmark";

const container = "w-[min(1320px,calc(100%-clamp(40px,6vw,96px)))] mx-auto";
const link = "inline-flex min-h-8 items-center gap-1.5 text-[14px] text-muted transition-colors duration-150 hover:text-foreground pointer-coarse:min-h-11";
const external = <ArrowUpRightIcon size={12} aria-hidden="true" />;

// desktopOnly links are left out on phones, where each long list keeps only its index page.
type Item = { label: string; href: string; docs?: boolean; external?: boolean; desktopOnly?: boolean };

const groups: { title: string; items: Item[] }[] = [
  {
    title: "Product",
    items: [
      { label: "How it works", href: "/#how-it-works" },
      { label: "Pricing", href: "/pricing" },
      { label: "Sign in", href: "/login" },
    ],
  },
  {
    title: "Developers",
    items: [
      { label: "Docs", href: "/docs", docs: true },
      { label: "Quickstart", href: "/docs/quickstart", docs: true },
      { label: "API reference", href: "/docs/api", docs: true },
      { label: "Set up with an AI agent", href: "/docs/agents", docs: true },
      { label: "GitHub", href: "https://github.com/Shubbu03/cascadehook", external: true },
    ],
  },
  {
    title: "Free tools",
    items: [
      { label: "Webhook tester", href: "/tools/webhook-tester" },
      { label: "Discord webhook tester", href: "/tools/discord-webhook-tester", desktopOnly: true },
      { label: "Signature verifier", href: "/tools/webhook-signature-verifier", desktopOnly: true },
      { label: "Stripe verifier", href: "/tools/stripe-webhook-signature-verifier", desktopOnly: true },
      { label: "GitHub verifier", href: "/tools/github-webhook-signature-verifier", desktopOnly: true },
      { label: "Shopify HMAC verifier", href: "/tools/shopify-webhook-hmac-verifier", desktopOnly: true },
      { label: "Slack verifier", href: "/tools/slack-request-signature-verifier", desktopOnly: true },
      { label: "Signature schemes compared", href: "/tools/webhook-signature-comparison", desktopOnly: true },
      { label: "All tools", href: "/tools" },
    ],
  },
  {
    title: "Compare",
    items: [
      ...competitors.map((competitor) => ({ label: competitor.linkLabel, href: competitorPath(competitor), desktopOnly: true })),
      { label: "All comparisons", href: "/compare" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "Support", href: "/support" },
      { label: "Status", href: statusURL, external: true },
      { label: "Email us", href: `mailto:${supportEmail}`, external: true },
      { label: "Refunds", href: "/refunds" },
    ],
  },
];

function FooterLink({ item }: { item: Item }): ReactNode {
  if (item.docs) return <DocsLink path={item.href} className={link}>{item.label}</DocsLink>;
  if (item.external) {
    const newTab = item.href.startsWith("http");
    return (
      <a href={item.href} className={link} {...(newTab && { target: "_blank", rel: "noopener noreferrer" })}>
        {item.label} {newTab && external}
      </a>
    );
  }
  return <Link href={item.href} className={link}>{item.label}</Link>;
}

export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t border-solid border-border">
      <div className={`${container} flex justify-between gap-x-16 gap-y-12 pt-24 max-[80rem]:flex-col max-[53.125rem]:pt-18 max-[37.5rem]:gap-y-9 max-[37.5rem]:pt-12`}>
        <div className="min-w-0 shrink-0">
          <span className="block w-fit zoom-[1.35] max-[37.5rem]:zoom-[1.15]"><Brand href={null} /></span>
          <p className="mt-5 max-w-70 text-muted text-[14px] leading-[1.7]">Outbound webhooks, taken care of. Signed, retried, and on the record.</p>
        </div>
        <div className="grid grid-cols-[repeat(5,max-content)] gap-x-[clamp(32px,3.5vw,64px)] gap-y-12 max-[80rem]:justify-between max-[56rem]:grid-cols-3 max-[56rem]:justify-normal max-[37.5rem]:grid-cols-2 max-[37.5rem]:gap-x-6 max-[37.5rem]:gap-y-9">
          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title} className="min-w-0">
              <p className="font-mono text-[11px] tracking-[0.14em] text-muted/80 uppercase">{group.title}</p>
              <ul className="mt-4 mb-0 grid list-none gap-1 p-0">
                {group.items.map((item) => <li key={item.label} className={item.desktopOnly ? "max-[37.5rem]:hidden" : undefined}><FooterLink item={item} /></li>)}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      {/* On narrow screens the wordmark is shorter than this overlay, so the bottom padding keeps the legal row below it. */}
      <div className="relative mt-20 max-[37.5rem]:mt-10 max-[37.5rem]:pb-10">
        <div className="px-[clamp(12px,2vw,28px)]"><DeliveryStreams /></div>
        <FooterWordmark />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-background from-35% to-transparent pt-10 max-[37.5rem]:pt-6">
          <div className={`${container} flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-5 font-mono text-[11px] text-muted max-[37.5rem]:pb-4`}>
            <span>© 2026 Cascadehook</span>
            <span className="pointer-events-auto flex items-center gap-2.5">
              <Link href="/terms" className="transition-colors hover:text-foreground">Terms</Link>
              <span aria-hidden="true">·</span>
              <Link href="/privacy" className="transition-colors hover:text-foreground">Privacy</Link>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
