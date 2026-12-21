import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findGuide, guides, relatedGuides } from "@/features/guides/content";
import { GuidePage, guideMetadata } from "@/features/guides/guide-page";
import { guideMarkdown } from "@/features/guides/markdown";

export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const guide = findGuide((await params).slug);
  return guide ? guideMetadata(guide) : {};
}

export default async function Page({ params }: PageProps<"/guides/[slug]">) {
  const guide = findGuide((await params).slug);
  if (!guide) notFound();
  return <GuidePage guide={guide} related={relatedGuides(guide)} markdown={guideMarkdown(guide)} />;
}
