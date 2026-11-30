import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { DocsLink } from "@/components/docs-link";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbList, pageMetadata, siteName, siteURL } from "@/lib/site";
import { supportEmail } from "@/lib/support";
import { freePlanLine } from "../limits";
import { competitorLabel, competitorPath, competitors } from "./competitors";
import { compareDescription, compareDisclosure, compareIntro, compareMetaTitle, comparePath, compareTitle, compareTrademark, compareUpdated } from "./content";

export const compareMetadata: Metadata = pageMetadata({
  path: comparePath,
  title: compareMetaTitle,
  description: compareDescription,
  absoluteTitle: true,
  markdown: true,
});

export const textLink = "text-foreground underline underline-offset-[3px]";
export const heading = "text-[19px] font-medium tracking-[-.015em]";
export const column = "mx-auto w-full max-w-185";

export function ComparePage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: compareTitle,
        description: compareDescription,
        url: siteURL + comparePath,
        dateModified: compareUpdated,
        inLanguage: "en",
        hasPart: competitors.map((competitor) => ({ "@type": "TechArticle", headline: competitor.title, url: siteURL + competitorPath(competitor) })),
        publisher: { "@type": "Organization", "@id": siteURL + "/#organization", name: siteName, url: siteURL },
      },
      breadcrumbList([{ name: "Compare", path: comparePath }]),
    ],
  };

  return (
    <div>
      <JsonLd data={structuredData} />
      <header className={column}>
        <p data-ui="landing-eyebrow" className="text-accent text-[13px] leading-[1.6]">Compare</p>
        <h1 className="mt-2 text-[clamp(30px,3.6vw,42px)] font-medium leading-[1.15] tracking-[-.04em]">{compareTitle}</h1>
        <p className="mt-3 text-muted text-[15px] leading-[1.8]">{compareIntro}</p>
      </header>

      <ul className={`mt-10 grid grid-cols-2 gap-4 max-[45rem]:grid-cols-1 ${column}`}>
        {competitors.map((competitor) => (
          <li key={competitor.slug}>
            <Link
              href={competitorPath(competitor)}
              className="group flex h-full flex-col rounded-[14px] border border-solid border-border p-5.5 transition-colors duration-150 hover:border-input-border hover:bg-surface-hover motion-reduce:transition-none"
            >
              <span className="text-[16px] font-medium tracking-[-.01em]">{competitorLabel(competitor)}</span>
              <span className="mt-1.5 flex-1 text-muted text-[14px] leading-[1.7]">{competitor.blurb}</span>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[13px] text-accent">
                Read the comparison <ArrowRightIcon size={14} aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <TrySection />
      <SourcesSection sources={[]} disclosure={compareDisclosure} trademark={compareTrademark} />
    </div>
  );
}

export function TrySection() {
  return (
    <section aria-labelledby="try-heading" className={`mt-12 ${column} rounded-[14px] border border-solid border-border bg-surface p-6 max-[37.5rem]:p-5`}>
      <h2 id="try-heading" className={heading}>Try {siteName}</h2>
      <p className="mt-2 text-muted text-[14px] leading-[1.8]">Create a project, verify an endpoint, and publish your first event. {freePlanLine}</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href="/login" className="inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-accent hover:underline hover:underline-offset-4">
          Get started <ArrowRightIcon size={16} aria-hidden="true" />
        </Link>
        <DocsLink path="/docs/quickstart" className="inline-flex min-h-11 items-center text-[14px] hover:underline hover:underline-offset-4">Read the quickstart</DocsLink>
      </div>
    </section>
  );
}

export function SourcesSection({ sources, disclosure, trademark }: { sources: { label: string; href: string }[]; disclosure: string; trademark: string }) {
  return (
    <section aria-label="Sources and disclosure" className={`mt-12 ${column}`}>
      {sources.length > 0 && (
        <>
          <h2 className="text-[13px] font-medium text-muted">Sources</h2>
          <ul className="mt-2 mb-4 flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-[1.8]">
            {sources.map((source) => (
              <li key={source.href}><a href={source.href} className="text-muted underline underline-offset-[3px] hover:text-foreground" target="_blank" rel="noopener noreferrer">{source.label}</a></li>
            ))}
          </ul>
        </>
      )}
      <p className="text-muted text-[12px] leading-[1.6]">
        {disclosure} If something is wrong or out of date, <a href={`mailto:${supportEmail}`} className="underline underline-offset-[3px] hover:text-foreground">email us</a> and we&apos;ll fix it.
      </p>
      {trademark && <p className="mt-2 text-muted text-[12px] leading-[1.6]">{trademark}</p>}
    </section>
  );
}
