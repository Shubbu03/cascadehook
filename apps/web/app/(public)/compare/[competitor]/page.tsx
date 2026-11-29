import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompetitorPage, competitorMetadata } from "@/features/marketing/compare/competitor-page";
import { competitors, findCompetitor } from "@/features/marketing/compare/competitors";

export function generateStaticParams() {
  return competitors.map((competitor) => ({ competitor: competitor.slug }));
}

export async function generateMetadata({ params }: PageProps<"/compare/[competitor]">): Promise<Metadata> {
  const competitor = findCompetitor((await params).competitor);
  return competitor ? competitorMetadata(competitor) : {};
}

export default async function Page({ params }: PageProps<"/compare/[competitor]">) {
  const competitor = findCompetitor((await params).competitor);
  if (!competitor) notFound();
  return <CompetitorPage competitor={competitor} />;
}
