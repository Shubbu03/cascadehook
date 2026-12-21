import { guidesIndexMarkdown } from "@/features/guides/markdown";
import { markdownResponse } from "@/lib/markdown";

export function GET() {
  return markdownResponse(guidesIndexMarkdown(), "/guides");
}
