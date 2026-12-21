import { findGuide, guides } from "@/features/guides/content";
import { guidePath } from "@/features/guides/guide-page";
import { guideMarkdown } from "@/features/guides/markdown";
import { markdownResponse } from "@/lib/markdown";

export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

export async function GET(_request: Request, { params }: RouteContext<"/md/guides/[slug]">) {
  const guide = findGuide((await params).slug);
  if (!guide) return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/markdown; charset=utf-8" } });
  return markdownResponse(guideMarkdown(guide), guidePath(guide));
}
