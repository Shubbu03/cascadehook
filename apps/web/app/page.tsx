import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { faqStructuredData } from "@/components/marketing/faq-list";
import { LandingPage } from "@/components/marketing/landing-page";
import { homeDescription, homeFaq, homeTitle } from "@/features/marketing/home-content";
import { plans } from "@/lib/plans";
import { pageMetadata, siteName, siteURL } from "@/lib/site";
import { supportEmail } from "@/lib/support";


export const metadata: Metadata = pageMetadata({
  path: "/",
  title: homeTitle,
  description: homeDescription,
  absoluteTitle: true,
  markdown: true,
});

const organizationID = siteURL + "/#organization";

// No ratings or reviews here: structured data must only describe what is true.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": organizationID,
      name: siteName,
      url: siteURL,
      logo: siteURL + "/icon1.png",
      email: supportEmail,
      sameAs: ["https://github.com/Shubbu03/cascadehook"],
    },
    {
      "@type": "WebSite",
      "@id": siteURL + "/#website",
      name: siteName,
      alternateName: ["cascadehook.com"],
      url: siteURL,
      publisher: { "@id": organizationID },
    },
    {
      "@type": "SoftwareApplication",
      name: siteName,
      url: siteURL,
      description: homeDescription,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "USD",
        lowPrice: String(Math.min(...plans.map((plan) => plan.monthly_cents)) / 100),
        highPrice: String(Math.max(...plans.map((plan) => plan.monthly_cents)) / 100),
        offerCount: plans.length,
      },
      publisher: { "@id": organizationID },
    },
    faqStructuredData(homeFaq),
  ],
};

export default function HomePage() {
  return (
    <>
      <JsonLd data={structuredData} />
      <LandingPage />
    </>
  );
}
