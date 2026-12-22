import { describe, expect, test } from "bun:test";
import { tools } from "@/features/tools/catalog";
import { findGuide, guideGroups, guides } from "./content";
import { guideMarkdown, guidesIndexMarkdown } from "./markdown";

describe("guides", () => {
  test("slugs are unique and URL-safe", () => {
    const slugs = guides.map((guide) => guide.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  test("related guides and tools exist", () => {
    const toolHrefs = new Set<string>(tools.map((tool) => tool.href));
    for (const guide of guides) {
      expect(toolHrefs.has(guide.tool.href)).toBe(true);
      for (const slug of guide.related) {
        expect(slug).not.toBe(guide.slug);
        expect(findGuide(slug)).toBeDefined();
      }
    }
  });

  test("every guide is listed under its provider", () => {
    const index = guidesIndexMarkdown();
    expect(guideGroups.flatMap((group) => group.guides)).toHaveLength(guides.length);
    for (const group of guideGroups) {
      expect(group.guides.length).toBeGreaterThan(0);
      expect(index).toContain(`## ${group.label}`);
    }
    for (const guide of guides) expect(index).toContain(`/guides/${guide.slug}.md`);
  });

  test("updated dates are ISO days", () => {
    for (const guide of guides) expect(Number.isNaN(Date.parse(guide.updated + "T00:00:00Z"))).toBe(false);
  });

  test("Markdown copies keep the error text and code", () => {
    for (const guide of guides) {
      const markdown = guideMarkdown(guide);
      for (const message of guide.messages) expect(markdown).toContain(message.text);
      expect(markdown).not.toContain("[object");
      expect(markdown).toContain("https://cascadehook.com" + guide.tool.href);
    }
  });

  test("Markdown copies keep code blocks fenced with their line breaks", () => {
    const guide = findGuide("stripe-webhook-request-body-differs")!;
    expect(guideMarkdown(guide)).toContain("```\nimport hashlib\n\nprint(");
  });
});
