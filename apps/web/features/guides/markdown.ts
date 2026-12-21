import { freePlanLine } from "@/features/marketing/limits";
import { toMarkdown } from "@/lib/markdown";
import { siteName, siteURL } from "@/lib/site";
import { guides, relatedGuides } from "./content";
import { type Guide, guidePath, guidesPath, providers } from "./guide-page";

export function guideMarkdown(guide: Guide) {
  const provider = providers[guide.provider];
  return [
    `# ${guide.title}`,
    `Source: ${siteURL}${guidePath(guide)}. Updated ${guide.updated}. Applies to ${guide.libraries}.`,
    "## The error",
    guide.messages.map((message) => `${message.source}:\n\n\`\`\`text\n${message.text}\n\`\`\``).join("\n\n"),
    "## Short answer",
    toMarkdown(guide.answer),
    toMarkdown(guide.body),
    "## Find out which input is wrong",
    `${toMarkdown(guide.tool.pitch)} Open the [${guide.tool.label}](${siteURL}${guide.tool.href}).`,
    "## Related",
    [
      ...relatedGuides(guide).map((item) => `- [${item.shortTitle}](${siteURL}${guidePath(item)}.md)`),
      `- [All webhook error guides](${siteURL}${guidesPath}.md)`,
      `- [${siteName}](${siteURL}/index.md) sends webhooks signed with Standard Webhooks, retries failures for up to 72 hours, and keeps every attempt for replay. ${freePlanLine}`,
    ].join("\n"),
    `${provider.name} is a trademark of ${provider.owner.replace(/\.$/, "")}. ${siteName} isn't affiliated with or endorsed by ${provider.name}. Error messages are quoted from ${provider.name}'s open-source libraries.`,
  ].join("\n\n");
}

export function guidesIndexMarkdown() {
  return [
    "# Webhook error guides",
    "Fixes for the exact errors webhook libraries throw, with the cause and working code for each framework.",
    "## Stripe",
    guides
      .filter((guide) => guide.provider === "stripe")
      .map((guide) => `- [${guide.shortTitle}](${siteURL}${guidePath(guide)}.md): ${guide.description}`)
      .join("\n"),
    "## Tools",
    `Free signature verifiers and a live webhook tester are listed at [webhook tools](${siteURL}/tools.md).`,
  ].join("\n\n");
}
