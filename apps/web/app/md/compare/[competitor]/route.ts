import { competitorMarkdown } from "@/features/marketing/compare/compare-markdown";
import { competitorPath, competitors, findCompetitor } from "@/features/marketing/compare/competitors";
import { markdownResponse } from "@/lib/markdown";

export function generateStaticParams() {
  return competitors.map((competitor) => ({ competitor: competitor.slug }));
}

export async function GET(_request: Request, { params }: RouteContext<"/md/compare/[competitor]">) {
  const competitor = findCompetitor((await params).competitor);
  if (!competitor) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/markdown; charset=utf-8" } });
  return markdownResponse(competitorMarkdown(competitor), competitorPath(competitor));
}
