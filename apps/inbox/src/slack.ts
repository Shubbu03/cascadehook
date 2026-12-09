import type { CaptureRecord } from "./capture";

// Slack's challenges are short tokens; the bound keeps the reflected value tiny and printable.
const challengePattern = /^[\x21-\x7e]{1,256}$/;

// The Events API won't save a request URL until it gets its url_verification challenge back.
// The inbox has no Slack signing secret, so it can't check the request; echoing an opaque
// token as JSON gives nothing away.
export function slackChallengeResponse(record: CaptureRecord): string | null {
  if (record.method !== "POST" || record.truncated || record.body.byteLength > 4096) return null;
  try {
    const parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(record.body)) as { type?: unknown; challenge?: unknown };
    if (parsed.type !== "url_verification" || typeof parsed.challenge !== "string" || !challengePattern.test(parsed.challenge)) return null;
    return JSON.stringify({ challenge: parsed.challenge });
  } catch {
    return null;
  }
}
