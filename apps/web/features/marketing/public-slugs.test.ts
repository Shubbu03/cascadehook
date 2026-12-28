import { describe, expect, test } from "bun:test";
import { guides } from "@/features/guides/content";
import { compareSlugs, guideSlugs, isMissingPublicPage } from "@/lib/public-slugs";
import { competitors } from "./compare/competitors";

describe("public slugs", () => {
  test("match the published guides and comparisons", () => {
    expect([...guideSlugs].sort()).toEqual(guides.map((guide) => guide.slug).sort());
    expect([...compareSlugs].sort()).toEqual(competitors.map((competitor) => competitor.slug).sort());
  });

  test("only unknown guides and comparisons are missing", () => {
    for (const path of ["/guides/nope", "/compare/nope", "/guides/svix-alternative"]) expect(isMissingPublicPage(path)).toBe(true);
    for (const path of ["/", "/guides", "/compare", "/compare/svix-alternative", "/tools/webhook-tester", "/guides/slack-request-timestamp-stale"]) {
      expect(isMissingPublicPage(path)).toBe(false);
    }
  });
});
