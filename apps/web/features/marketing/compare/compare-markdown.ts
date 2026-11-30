import { siteName, siteURL } from "@/lib/site";
import { freePlanLine } from "../limits";
import { supportEmail } from "@/lib/support";
import {
  chooseThemTitle, type Competitor, competitorLabel, competitorPath, competitors, competitorTrademark, switchingTitle, tableFootnote,
} from "./competitors";
import { compareDisclosure, compareIntro, compareTitle, compareTrademark } from "./content";

const cell = (text: string) => text.replace(/\|/g, "\\|");
const tryLine = `[Create a project](${siteURL}/login) or read the [quickstart](${siteURL}/docs/quickstart.md). ${freePlanLine}`;

export function compareMarkdown() {
  return [
    `# ${compareTitle}`,
    compareIntro,
    competitors.map((competitor) => `## [${competitorLabel(competitor)}](${siteURL}${competitorPath(competitor)}.md)\n\n${competitor.blurb}`).join("\n\n"),
    `## Try ${siteName}`,
    tryLine,
    `${compareDisclosure} If something is wrong or out of date, email ${supportEmail}.`,
    compareTrademark,
  ].join("\n\n");
}

export function competitorMarkdown(competitor: Competitor) {
  const table = [
    `| | ${siteName} | ${competitor.name} |`,
    "|---|---|---|",
    ...competitor.rows.map((row) => `| **${row.label}** | ${row.ahead ? `**${cell(row.ours)}**` : cell(row.ours)} | ${cell(row.theirs)} |`),
  ].join("\n");
  const footnote = tableFootnote(competitor);
  const others = competitors.filter((other) => other.slug !== competitor.slug);
  return [
    `# ${competitor.title}`,
    ...(competitor.note ? [competitor.note] : []),
    competitor.summary,
    "## At a glance",
    table,
    ...(footnote ? [footnote] : []),
    "## Which one fits",
    `### ${chooseThemTitle(competitor)}\n\n${competitor.chooseThem}`,
    `### Choose ${siteName} if\n\n${competitor.chooseUs}`,
    `## ${switchingTitle(competitor)}`,
    competitor.switching.map((item) => `- ${item}`).join("\n"),
    `See [endpoint verification](${siteURL}/docs/security/verification.md) and the [quickstart](${siteURL}/docs/quickstart.md).`,
    `Other comparisons: ${others.map((other) => `[${competitorLabel(other)}](${siteURL}${competitorPath(other)}.md)`).join(" · ")}`,
    `## Try ${siteName}`,
    tryLine,
    ...(competitor.sources.length ? ["## Sources", competitor.sources.map((source) => `- [${source.label}](${source.href})`).join("\n")] : []),
    `${compareDisclosure} If something is wrong or out of date, email ${supportEmail}.`,
    ...(competitor.owner ? [competitorTrademark(competitor)] : []),
  ].join("\n\n");
}
