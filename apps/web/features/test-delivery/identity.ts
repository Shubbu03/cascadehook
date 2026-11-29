import { inboxBaseURL } from "@/features/tools/webhook-tester/inbox-client";

// Real application events never match this type, so a test endpoint only ever
// receives deliveries the dashboard publishes for it.
export const testEventType = "cascadehook.test";

export function isTestEndpoint(endpoint: { url: string; event_types: readonly string[] }, base = inboxBaseURL) {
  if (!base) return false;
  try {
    return new URL(endpoint.url).origin === new URL(base).origin &&
      endpoint.event_types.length === 1 && endpoint.event_types[0] === testEventType;
  } catch {
    return false;
  }
}

// The inbox and its test endpoint are created together, and the inbox lives 24 hours.
const testInboxLifetimeMs = 24 * 60 * 60 * 1000;

export function isExpiredTestEndpoint(endpoint: { url: string; event_types: readonly string[]; created_at: string }, now: number, base = inboxBaseURL) {
  return isTestEndpoint(endpoint, base) && Date.parse(endpoint.created_at) + testInboxLifetimeMs <= now;
}
