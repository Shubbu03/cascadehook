import { ArrowRightIcon, ArrowUpRightIcon, FileTextIcon, WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonStyles } from "@/components/button";
import { CopyButton } from "@/components/copy-button";
import { JsonLd } from "@/components/json-ld";
import { ProductCallout, prose, textLink } from "@/features/tools/tool-page-parts";
import { breadcrumbList, pageMetadata, siteName, siteURL } from "@/lib/site";

export type GuideProvider = "stripe" | "standard-webhooks" | "github" | "slack" | "shopify";

export type Guide = {
  slug: string;
  provider: GuideProvider;
  // The H1. Starts with the provider and quotes the error, as developers paste it into search.
  title: string;
  // A short name for lists and link text.
  shortTitle: string;
  metaTitle: string;
  description: string;
  updated: string;
  libraries: string;
  messages: { source: string; text: string }[];
  answer: ReactNode;
  body: ReactNode;
  tool: { href: string; label: string; pitch: ReactNode };
  related: string[];
};

type Provider = {
  // Heads the provider's section on /guides and its breadcrumb.
  label: string;
  // Goes before "error" or "errors" in a sentence.
  topic: string;
  // A tool icon name.
  icon: string;
  notice: string;
};

const trademark = (name: string, owner: string, quoted: string) =>
  `${name} is a trademark of ${owner}. ${siteName} isn't affiliated with or endorsed by ${name}. Error messages are quoted from ${quoted}.`;

// Order is the order of the sections on /guides.
export const providers: Record<GuideProvider, Provider> = {
  stripe: {
    label: "Stripe webhooks",
    topic: "Stripe webhook",
    icon: "stripe",
    notice: trademark("Stripe", "Stripe, Inc", "Stripe's open-source libraries"),
  },
  "standard-webhooks": {
    label: "Standard Webhooks and Svix",
    topic: "Standard Webhooks",
    icon: "webhooks",
    notice: `Svix and Clerk are trademarks of their respective owners. ${siteName} isn't affiliated with or endorsed by either. Error messages are quoted from the open-source Standard Webhooks, Svix and Clerk libraries.`,
  },
  github: {
    label: "GitHub webhooks",
    topic: "GitHub webhook",
    icon: "github",
    notice: trademark("GitHub", "GitHub, Inc", "the open-source Octokit and go-github libraries"),
  },
  slack: {
    label: "Slack requests",
    topic: "Slack request",
    icon: "slack",
    notice: trademark("Slack", "Slack Technologies, LLC", "Slack's open-source Bolt frameworks and the slack-go library"),
  },
  shopify: {
    label: "Shopify webhooks",
    topic: "Shopify webhook",
    icon: "shopify",
    notice: trademark("Shopify", "Shopify Inc", "Shopify's open-source libraries"),
  },
};

export const guidesPath = "/guides";
export const guidePath = (guide: Pick<Guide, "slug">) => `${guidesPath}/${guide.slug}`;

export const guideProse = `${prose} [&_h2]:text-[19px] [&_h2]:font-medium [&_h2]:leading-[1.35] [&_h2]:tracking-[-.015em] [&_h2:not(:first-child)]:mt-11 [&_h2+p]:mt-2.5 [&_h3+[data-ui~='code-block']]:mt-2.5 [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-[3px]`;

export function formatGuideDate(date: string) {
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
}

export function guideMetadata(guide: Guide): Metadata {
  return pageMetadata({ path: guidePath(guide), title: guide.metaTitle, description: guide.description, absoluteTitle: true, markdown: true });
}

export function guideAiPrompt(guide: Guide) {
  return `Read ${siteURL}${guidePath(guide)}.md and use it to fix this ${providers[guide.provider].topic} error in my code.`;
}

export function GuidePage({ guide, related, markdown }: { guide: Guide; related: Guide[]; markdown: string }) {
  const provider = providers[guide.provider];
  const path = guidePath(guide);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        headline: guide.title,
        description: guide.description,
        url: siteURL + path,
        dateModified: guide.updated,
        inLanguage: "en",
        about: provider.label,
        publisher: { "@type": "Organization", "@id": siteURL + "/#organization", name: siteName, url: siteURL },
      },
      breadcrumbList([{ name: "Guides", path: guidesPath }, { name: guide.shortTitle, path }]),
    ],
  };

  return (
    <article>
      <JsonLd data={structuredData} />
      <header className="mx-auto w-full max-w-185">
        <nav aria-label="Breadcrumb" className="text-[13px] leading-[1.6]">
          <Link href={guidesPath} className="text-muted underline decoration-input-border underline-offset-[3px] hover:text-foreground hover:decoration-current">Guides</Link>
          <span className="text-muted" aria-hidden="true"> / </span>
          <span className="text-accent">{provider.label}</span>
        </nav>
        <h1 className="mt-2 text-[clamp(26px,3.2vw,36px)] font-medium leading-[1.2] tracking-[-.035em] wrap-break-word">{guide.title}</h1>
        <p className="mt-3 text-muted text-[13px] leading-[1.6]">
          Updated <time dateTime={guide.updated}>{formatGuideDate(guide.updated)}</time> · {guide.libraries}
        </p>
        <GuideAiActions guide={guide} markdown={markdown} />
      </header>

      <div className="mx-auto mt-8 w-full max-w-185">
        <section aria-labelledby="error-heading">
          <h2 id="error-heading" className="text-[13px] font-medium text-muted">The error</h2>
          <ul className="mt-2.5 grid gap-2.5">
            {guide.messages.map((message) => (
              <li key={message.source} className="rounded-[10px] border border-solid border-danger/35 bg-danger-subtle px-4 py-3">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-danger">
                  <WarningCircleIcon size={14} weight="bold" aria-hidden="true" />
                  {message.source}
                </span>
                <code className="mt-1 block font-mono text-[12.5px] leading-[1.7] whitespace-pre-wrap wrap-anywhere">{message.text}</code>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="answer-heading" className="mt-8 border-l-2 border-solid border-accent pl-5">
          <h2 id="answer-heading" className="text-[15px] font-medium">Short answer</h2>
          <div className="mt-1.5 text-muted text-[15px] leading-[1.8] [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-foreground [&_p+p]:mt-3">{guide.answer}</div>
        </section>

        <div className={`${guideProse} mt-11`}>{guide.body}</div>

        <aside aria-labelledby="tool-heading" className="mt-12 rounded-[14px] border border-solid border-accent/40 bg-accent-subtle p-6 max-[37.5rem]:p-5">
          <h2 id="tool-heading" className="text-[17px] font-medium tracking-[-.015em]">Find out which input is wrong</h2>
          <p className="mt-1.5 text-muted text-[14px] leading-[1.75] [&_code]:font-mono [&_code]:text-[12.5px] [&_code]:text-foreground">{guide.tool.pitch}</p>
          <Link href={guide.tool.href} className="mt-3 inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-accent hover:underline hover:underline-offset-4">
            Open the {guide.tool.label} <ArrowRightIcon size={15} aria-hidden="true" />
          </Link>
        </aside>

        {related.length > 0 && (
          <nav aria-labelledby="related-heading" className="mt-12">
            <h2 id="related-heading" className="text-[13px] font-medium text-muted">Related {provider.topic} errors</h2>
            <ul className="mt-3 grid gap-2">
              {related.map((item) => (
                <li key={item.slug}>
                  <Link href={guidePath(item)} className={`${textLink} text-[14px] leading-[1.7]`}>{item.shortTitle}</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      <ProductCallout standardWebhooks={guide.provider === "standard-webhooks"} />

      <p className="mt-10 text-muted text-[12px] leading-[1.6]">
        {provider.notice}
      </p>
    </article>
  );
}

function GuideAiActions({ guide, markdown }: { guide: Guide; markdown: string }) {
  const markdownPath = `${guidePath(guide)}.md`;
  const prompt = encodeURIComponent(guideAiPrompt(guide));
  const linkStyle = buttonStyles({ variant: "secondary", size: "small" });
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2" aria-label="Use this guide with an AI assistant" role="group">
      <CopyButton value={markdown} label="Copy as Markdown" successMessage="Guide copied as Markdown. Paste it into your AI assistant." variant="secondary" />
      <a href={markdownPath} className={linkStyle}>
        <FileTextIcon size={16} aria-hidden="true" /> View as Markdown
      </a>
      <a href={`https://chatgpt.com/?q=${prompt}`} target="_blank" rel="noopener noreferrer" className={linkStyle}>
        Ask ChatGPT <ArrowUpRightIcon size={14} aria-hidden="true" />
      </a>
      <a href={`https://claude.ai/new?q=${prompt}`} target="_blank" rel="noopener noreferrer" className={linkStyle}>
        Ask Claude <ArrowUpRightIcon size={14} aria-hidden="true" />
      </a>
    </div>
  );
}
