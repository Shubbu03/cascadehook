import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { breadcrumbList, pageMetadata, siteName, siteURL } from "@/lib/site";
import { references } from "./catalog";
import { ProductCallout } from "./tool-page-parts";
import { comparisonNotes, comparisonPath, comparisonRows, comparisonSummary } from "./comparison";

const reference = references.find((item) => item.href === comparisonPath)!;

export const comparisonMetadata: Metadata = pageMetadata({
  path: comparisonPath,
  title: "Webhook Signature Schemes Compared",
  description: reference.description,
  markdown: true,
});

// Below 600px each row stacks, and every cell shows its column name from data-label.
export const comparisonTable = "w-full border-collapse text-left text-[13px] leading-[1.65] [&_th]:border-b [&_th]:border-solid [&_th]:border-border [&_th]:py-2.5 [&_th]:pr-5 [&_th]:align-bottom [&_th]:font-medium [&_th]:text-muted [&_td]:border-b [&_td]:border-solid [&_td]:border-border [&_td]:py-3 [&_td]:pr-5 [&_td]:align-top [&_td]:text-muted [&_tbody_th]:text-foreground [&_tbody_th]:align-top [&_code]:font-mono [&_code]:text-[12px] [&_code]:text-foreground max-[37.5rem]:[&_thead]:sr-only max-[37.5rem]:[&_tbody]:block max-[37.5rem]:[&_tr]:block max-[37.5rem]:[&_tr]:border-b max-[37.5rem]:[&_tr]:border-solid max-[37.5rem]:[&_tr]:border-border max-[37.5rem]:[&_tr]:py-4 max-[37.5rem]:[&_tbody_th]:block max-[37.5rem]:[&_tbody_th]:border-0 max-[37.5rem]:[&_tbody_th]:p-0 max-[37.5rem]:[&_tbody_th]:text-[14px] max-[37.5rem]:[&_td]:block max-[37.5rem]:[&_td]:border-0 max-[37.5rem]:[&_td]:pt-2.5 max-[37.5rem]:[&_td]:pb-0 max-[37.5rem]:[&_td]:pr-0 max-[37.5rem]:[&_td]:wrap-anywhere max-[37.5rem]:[&_td]:before:block max-[37.5rem]:[&_td]:before:font-mono max-[37.5rem]:[&_td]:before:text-[11px] max-[37.5rem]:[&_td]:before:font-normal max-[37.5rem]:[&_td]:before:text-muted max-[37.5rem]:[&_td]:before:content-[attr(data-label)]";
const textLink = "text-foreground underline underline-offset-[3px]";

export function ComparisonPage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TechArticle",
        headline: reference.title,
        description: reference.description,
        url: siteURL + comparisonPath,
        dateModified: reference.updated,
        inLanguage: "en",
        publisher: { "@type": "Organization", "@id": siteURL + "/#organization", name: siteName, url: siteURL },
      },
      breadcrumbList([{ name: "Tools", path: "/tools" }, { name: reference.title, path: comparisonPath }]),
    ],
  };

  return (
    <div>
      <JsonLd data={structuredData} />
      <header className="mx-auto w-full max-w-185">
        <nav aria-label="Breadcrumb" className="text-[13px] leading-[1.6]">
          <Link href="/tools" className="text-muted underline decoration-input-border underline-offset-[3px] hover:text-foreground hover:decoration-current">Tools</Link>
          <span className="text-muted" aria-hidden="true"> / </span>
          <span className="text-accent">Reference</span>
        </nav>
        <h1 className="mt-2 text-[clamp(30px,3.6vw,42px)] font-medium leading-[1.15] tracking-[-.04em]">{reference.title}</h1>
        <p className="mt-3 text-muted text-[15px] leading-[1.8]">{comparisonSummary}</p>
      </header>

      <section aria-labelledby="signing-heading" className="mt-10">
        <h2 id="signing-heading" className="text-[19px] font-medium tracking-[-.015em]">How each request is signed</h2>
        <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="signing-heading">
          <table className={`${comparisonTable} min-[37.5rem]:min-w-270`}>
            <thead>
              <tr><th scope="col">Scheme</th><th scope="col">Headers</th><th scope="col">Signed message</th><th scope="col">Algorithm</th><th scope="col">Encoding</th><th scope="col">Key</th><th scope="col">Timestamp tolerance</th></tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr key={row.name}>
                  <th scope="row" className="font-medium">
                    {row.verifier && row.name !== siteName ? <Link href={row.verifier} className={textLink}>{row.name}</Link> : row.name}
                  </th>
                  <td data-label="Headers">{row.headers.map((header, index) => <span key={header}>{index > 0 && ", "}<code>{header}</code></span>)}</td>
                  <td data-label="Signed message"><code>{row.message}</code></td>
                  <td data-label="Algorithm">{row.algorithm}</td>
                  <td data-label="Encoding">{row.encoding}</td>
                  <td data-label="Key">{row.key}</td>
                  <td data-label="Timestamp tolerance">{row.tolerance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="delivery-heading" className="mt-12">
        <h2 id="delivery-heading" className="text-[19px] font-medium tracking-[-.015em]">Retries and response deadlines</h2>
        <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="delivery-heading">
          <table className={`${comparisonTable} min-[37.5rem]:min-w-240`}>
            <thead>
              <tr><th scope="col">Sender</th><th scope="col">Automatic retries</th><th scope="col">Response deadline</th><th scope="col">Source</th></tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr key={row.name}>
                  <th scope="row" className="font-medium">{row.name}</th>
                  <td data-label="Automatic retries">{row.retries}</td>
                  <td data-label="Response deadline">{row.deadline}</td>
                  <td data-label="Source"><a href={row.source.href} className={textLink} target="_blank" rel="noopener noreferrer">{row.source.label}</a><span className="block text-[12px]">Checked {row.checked}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-muted text-[12px] leading-[1.6]">Each row was checked against the provider&apos;s documentation on the date shown. &ldquo;Not stated&rdquo; means the cited documentation doesn&apos;t say.</p>
      </section>

      <section aria-labelledby="notes-heading" className="mx-auto mt-12 w-full max-w-185">
        <h2 id="notes-heading" className="text-[19px] font-medium tracking-[-.015em]">What the differences mean</h2>
        <ul className="mt-3 pl-5.5 [list-style:disc] [&_li]:mt-1.5 [&_li]:text-muted [&_li]:text-[14px] [&_li]:leading-[1.75]">
          {comparisonNotes.map((note) => <li key={note}>{note}</li>)}
        </ul>
      </section>

      <ProductCallout standardWebhooks={false} />

      <p className="mt-10 text-muted text-[13px] leading-[1.7]">
        Debugging a mismatch? Each scheme has a free verifier that shows which input is wrong; start from the <Link href="/tools" className={textLink}>webhook tools</Link>.
      </p>
    </div>
  );
}
