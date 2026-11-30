// Only a coarse first-touch label is kept, never the URL or referrer.
// Keep in sync with accounts.AcquisitionSources and the organizations CHECK constraint.
export const acquisitionCookie = "ch_source";

export const acquisitionSources = [
  "chatgpt", "perplexity", "claude", "gemini", "copilot",
  "google", "bing", "duckduckgo", "brave",
  "x", "linkedin", "reddit", "hackernews", "github", "producthunt",
  "other",
] as const;

export type AcquisitionSource = (typeof acquisitionSources)[number];

const hostSources: [RegExp, AcquisitionSource][] = [
  [/(^|\.)(chatgpt\.com|openai\.com)$/, "chatgpt"],
  [/(^|\.)perplexity\.ai$/, "perplexity"],
  [/(^|\.)claude\.ai$/, "claude"],
  [/^gemini\.google\.com$/, "gemini"],
  [/^copilot\.microsoft\.com$/, "copilot"],
  [/(^|\.)google\.[a-z.]+$/, "google"],
  [/(^|\.)bing\.com$/, "bing"],
  [/(^|\.)duckduckgo\.com$/, "duckduckgo"],
  [/^search\.brave\.com$/, "brave"],
  [/(^|\.)(x\.com|twitter\.com|t\.co)$/, "x"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "linkedin"],
  [/(^|\.)reddit\.com$/, "reddit"],
  [/^news\.ycombinator\.com$/, "hackernews"],
  [/(^|\.)github\.com$/, "github"],
  [/(^|\.)producthunt\.com$/, "producthunt"],
];

const utmSources: Record<string, AcquisitionSource> = {
  twitter: "x", hn: "hackernews", ycombinator: "hackernews", ph: "producthunt",
};

function fromHost(host: string): AcquisitionSource {
  const name = host.toLowerCase().replace(/^www\./, "");
  return hostSources.find(([pattern]) => pattern.test(name))?.[1] ?? "other";
}

export function isAcquisitionSource(value: unknown): value is AcquisitionSource {
  return typeof value === "string" && (acquisitionSources as readonly string[]).includes(value);
}

// Returns undefined for direct visits and internal navigation, so a later real source can still be recorded.
export function classifyAcquisition(url: URL, referrer: string): AcquisitionSource | undefined {
  const utm = url.searchParams.get("utm_source")?.trim().toLowerCase();
  if (utm) {
    if (isAcquisitionSource(utm)) return utm;
    if (utmSources[utm]) return utmSources[utm];
    return fromHost(utm);
  }
  if (!referrer) return undefined;
  let host: string;
  try {
    host = new URL(referrer).hostname;
  } catch {
    return undefined;
  }
  if (host === url.hostname || host.endsWith(".cascadehook.com") || host === "cascadehook.com") return undefined;
  return fromHost(host);
}
