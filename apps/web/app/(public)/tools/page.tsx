import { ArrowRightIcon, DiscordLogoIcon, GithubLogoIcon, SealCheckIcon, SlackLogoIcon, StripeLogoIcon, TableIcon, TrayArrowDownIcon, WebhooksLogoIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { guides } from "@/features/guides/content";
import { guidePath, guidesPath } from "@/features/guides/guide-page";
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
        <h2 id="guides-heading" className="text-[13px] font-medium text-muted">Stripe webhook error guides</h2>
        <ul className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 max-[53.125rem]:grid-cols-1">
          {guides.map((guide) => (
            <li key={guide.slug}>
              <Link href={guidePath(guide)} className="text-[14px] leading-[1.7] text-foreground underline decoration-input-border underline-offset-[3px] hover:decoration-current">{guide.shortTitle}</Link>
            </li>
          ))}
        </ul>
        <Link href={guidesPath} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[13px] font-medium text-accent hover:underline hover:underline-offset-4">
          All guides <ArrowRightIcon size={15} aria-hidden="true" />
        </Link>
      </section>
      <ProductCallout />
    </div>
  );
}

const toolIcons = {
  inbox: TrayArrowDownIcon,
  discord: DiscordLogoIcon,
  webhooks: WebhooksLogoIcon,
  stripe: StripeLogoIcon,
  github: GithubLogoIcon,
  shopify: ShopifyLogoIcon,
  slack: SlackLogoIcon,
};

function ToolIcon({ icon }: { icon: string }) {
  const Icon = toolIcons[icon as keyof typeof toolIcons] ?? SealCheckIcon;
  return <Icon size={24} weight="fill" aria-hidden="true" />;
}

// Phosphor has no Shopify logo; this is the Simple Icons mark (CC0), padded to match Phosphor's filled logos.
function ShopifyLogoIcon({ size }: { size: number; weight?: string }) {
  return (
    <svg width={size} height={size} viewBox="-2 -2 28 28" fill="currentColor" aria-hidden="true">
      <path d="M15.337 23.979l7.216-1.561s-2.604-17.613-2.625-17.73c-.018-.116-.114-.192-.211-.192s-1.929-.136-1.929-.136-1.275-1.274-1.439-1.411c-.045-.037-.075-.057-.121-.074l-.914 21.104h.023zM11.71 11.305s-.81-.424-1.774-.424c-1.447 0-1.504.906-1.504 1.141 0 1.232 3.24 1.715 3.24 4.629 0 2.295-1.44 3.76-3.406 3.76-2.354 0-3.54-1.465-3.54-1.465l.646-2.086s1.245 1.066 2.28 1.066c.675 0 .975-.545.975-.932 0-1.619-2.654-1.694-2.654-4.359-.034-2.237 1.571-4.416 4.827-4.416 1.257 0 1.875.361 1.875.361l-.945 2.715-.02.01zM11.17.83c.136 0 .271.038.405.135-.984.465-2.064 1.639-2.508 3.992-.656.213-1.293.405-1.889.578C7.697 3.75 8.951.84 11.17.84V.83zm1.235 2.949v.135c-.754.232-1.583.484-2.394.736.466-1.777 1.333-2.645 2.085-2.971.193.501.309 1.176.309 2.1zm.539-2.234c.694.074 1.141.867 1.429 1.755-.349.114-.735.231-1.158.366v-.252c0-.752-.096-1.371-.271-1.871v.002zm2.992 1.289c-.02 0-.06.021-.078.021s-.289.075-.714.21c-.423-1.233-1.176-2.37-2.508-2.37h-.115C12.135.209 11.669 0 11.265 0 8.159 0 6.675 3.877 6.21 5.846c-1.194.365-2.063.636-2.16.674-.675.213-.694.232-.772.87-.075.462-1.83 14.063-1.83 14.063L15.009 24l.927-21.166z" />
    </svg>
  );
}
