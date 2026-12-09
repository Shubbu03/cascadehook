import type { Metadata } from "next";
import Link from "next/link";
import { DocsLink } from "@/components/docs-link";
import { JsonLd } from "@/components/json-ld";
import { FaqList, faqStructuredData } from "@/components/marketing/faq-list";
import { comparisonTable } from "@/features/tools/comparison-page";
import { breadcrumbList, pageMetadata, siteName, siteURL } from "@/lib/site";
import { column, heading, SourcesSection, textLink, TrySection } from "./compare-page";
import {
  chooseThemTitle, type Competitor, competitorLabel, competitorPath, competitors, competitorTrademark, competitorsUpdated, othersTitle, reasonsTitle, switchingTitle,
  tableFootnote,
} from "./competitors";
import { compareDisclosure, comparePath } from "./content";

export function competitorMetadata(competitor: Competitor): Metadata {
  return pageMetadata({
    path: competitorPath(competitor),
    title: competitor.metaTitle,
    description: competitor.description,
    absoluteTitle: true,
    markdown: true,
  });
}

const body = "mt-2 text-muted text-[14px] leading-[1.8]";
const list = "mt-3 pl-5.5 [list-style:disc] [&_li]:mt-1.5 [&_li]:text-muted [&_li]:text-[14px] [&_li]:leading-[1.75]";

export function CompetitorPage({ competitor }: { competitor: Competitor }) {
  const path = competitorPath(competitor);
  const others = competitors.filter((other) => other.slug !== competitor.slug);
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        headline: competitor.title,
        description: competitor.description,
        url: siteURL + path,
        dateModified: competitorsUpdated,
        inLanguage: "en",
        publisher: { "@type": "Organization", "@id": siteURL + "/#organization", name: siteName, url: siteURL },
      },
      breadcrumbList([{ name: "Compare", path: comparePath }, { name: competitorLabel(competitor), path }]),
      ...(competitor.faq ? [faqStructuredData(competitor.faq)] : []),
    ],
  };

  return (
    <div>
      <JsonLd data={structuredData} />
      <header className={column}>
        <p data-ui="landing-eyebrow" className="text-accent text-[13px] leading-[1.6]">
          <Link href={comparePath} className="hover:underline hover:underline-offset-4">Compare</Link> / {competitorLabel(competitor)}
        </p>
        <h1 className="mt-2 text-[clamp(30px,3.6vw,42px)] font-medium leading-[1.15] tracking-[-.04em]">{competitor.title}</h1>
        {competitor.note && <p className="mt-3 text-muted text-[14px] leading-[1.8]">{competitor.note}</p>}
        <p className="mt-3 text-muted text-[15px] leading-[1.8]">{competitor.summary}</p>
      </header>

      {competitor.reasons && (
        <section aria-labelledby="reasons-heading" className={`mt-10 ${column}`}>
          <h2 id="reasons-heading" className={heading}>{reasonsTitle(competitor)}</h2>
          <ul className={list}>
            {competitor.reasons.map((reason) => <li key={reason}>{reason}</li>)}
          </ul>
        </section>
      )}

      <section aria-labelledby="table-heading" className="mx-auto mt-10 max-w-245">
        <h2 id="table-heading" className={heading}>At a glance</h2>
        <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="table-heading">
          <table className={`${comparisonTable} min-[37.5rem]:min-w-180`}>
            <thead>
              <tr>
                <th scope="col"><span className="sr-only">Feature</span></th>
                <th scope="col" className="text-foreground!">{siteName}</th>
                <th scope="col">{competitor.name}</th>
              </tr>
            </thead>
            <tbody>
              {competitor.rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="font-medium">{row.label}</th>
                  <td data-label={siteName} className={row.ahead ? "font-medium text-foreground!" : undefined}>{row.ours}</td>
                  <td data-label={competitor.name}>{row.theirs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {tableFootnote(competitor) && <p className="mt-3 text-muted text-[12px] leading-[1.6]">{tableFootnote(competitor)}</p>}
      </section>

      <section aria-labelledby="choose-heading" className={`mt-12 ${column}`}>
        <h2 id="choose-heading" className={heading}>Which one fits</h2>
        <dl className="mt-2">
          {[[chooseThemTitle(competitor), competitor.chooseThem], [`Choose ${siteName} if`, competitor.chooseUs]].map(([title, when]) => (
            <div key={title} className="border-b border-solid border-border py-4.5 last:border-b-0">
              <dt className="text-[15px] font-medium">{title}</dt>
              <dd className="mt-1.5 text-muted text-[14px] leading-[1.8]">{when}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="switch-heading" className={`mt-10 ${column}`}>
        <h2 id="switch-heading" className={heading}>{switchingTitle(competitor)}</h2>
        <ul className={list}>
          {competitor.switching.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <p className={`${body} mt-4`}>
          See <DocsLink path="/docs/security/verification" className={textLink}>endpoint verification</DocsLink> and the{" "}
          <DocsLink path="/docs/quickstart" className={textLink}>quickstart</DocsLink>.
        </p>
      </section>

      {competitor.faq && (
        <section aria-labelledby="faq-heading" className={`mt-10 ${column}`}>
          <h2 id="faq-heading" className={heading}>Questions</h2>
          <FaqList items={competitor.faq} className="mt-4" />
        </section>
      )}

      <section aria-labelledby="others-heading" className={`mt-10 ${column}`}>
        <h2 id="others-heading" className={heading}>{othersTitle(competitor)}</h2>
        <dl className="mt-2">
          {others.map((other) => (
            <div key={other.slug} className="border-b border-solid border-border py-3.5 last:border-b-0">
              <dt className="text-[15px] font-medium"><Link href={competitorPath(other)} className={textLink}>{competitorLabel(other)}</Link></dt>
              <dd className="mt-1 text-muted text-[14px] leading-[1.75]">{other.blurb}</dd>
            </div>
          ))}
        </dl>
      </section>

      <TrySection />
      <SourcesSection sources={competitor.sources} disclosure={compareDisclosure} trademark={competitorTrademark(competitor)} />
    </div>
  );
}
