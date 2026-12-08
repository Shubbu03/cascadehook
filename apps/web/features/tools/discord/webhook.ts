// Discord execute-webhook limits: https://discord.com/developers/docs/resources/webhook
export const limits = {
  content: 2000,
  username: 80,
  threadName: 100,
  embedTitle: 256,
  embedDescription: 4096,
};

const apiOrigin = "https://discord.com";
const hosts = new Set(["discord.com", "discordapp.com", "ptb.discord.com", "canary.discord.com", "ptb.discordapp.com", "canary.discordapp.com"]);
const webhookPath = /^\/api(?:\/v\d+)?\/webhooks\/(\d{17,20})\/([A-Za-z0-9_-]{20,100})(?:\/(slack|github))?\/?$/;

export type ParsedWebhook = {
  id: string;
  token: string;
  threadId: string;
  // Set when the pasted URL ended in /slack or /github, which expect another payload format.
  removedSuffix: string;
};

export type ParseResult = { ok: true; webhook: ParsedWebhook } | { ok: false; problem: string };

export function parseWebhookURL(value: string): ParseResult {
  const trimmed = value.trim();
  if (!trimmed) return { ok: false, problem: "Paste a Discord webhook URL." };
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return { ok: false, problem: "That isn't a URL. A Discord webhook URL starts with https://discord.com/api/webhooks/." };
  }
  if (!hosts.has(url.hostname.toLowerCase())) {
    return { ok: false, problem: `${url.hostname} isn't a Discord host. Copy the URL from Server Settings → Integrations → Webhooks.` };
  }
  const match = url.pathname.match(webhookPath);
  if (!match) {
    return { ok: false, problem: "The URL needs the webhook ID and token: https://discord.com/api/webhooks/<id>/<token>. Copy it again with Copy Webhook URL." };
  }
  return { ok: true, webhook: { id: match[1], token: match[2], threadId: url.searchParams.get("thread_id") ?? "", removedSuffix: match[3] ?? "" } };
}

// Requests always go to discord.com so the page's CSP only needs that one origin.
export function webhookEndpoint(webhook: ParsedWebhook, { threadId = "", wait = false, messageId = "" } = {}) {
  const url = new URL(`${apiOrigin}/api/v10/webhooks/${webhook.id}/${webhook.token}${messageId ? `/messages/${messageId}` : ""}`);
  if (wait) url.searchParams.set("wait", "true");
  if (threadId) url.searchParams.set("thread_id", threadId);
  return url.toString();
}

export type MessageInput = {
  content: string;
  username: string;
  avatarURL: string;
  embedTitle: string;
  embedDescription: string;
  embedURL: string;
  embedColor: string;
  includeEmbed: boolean;
  threadId: string;
  threadName: string;
  blockMentions: boolean;
};

export const emptyMessage: MessageInput = {
  content: "",
  username: "",
  avatarURL: "",
  embedTitle: "",
  embedDescription: "",
  embedURL: "",
  embedColor: "#5865f2",
  includeEmbed: false,
  threadId: "",
  threadName: "",
  blockMentions: true,
};

export type DiscordPayload = {
  content?: string;
  username?: string;
  avatar_url?: string;
  thread_name?: string;
  embeds?: { title?: string; description?: string; url?: string; color: number }[];
  allowed_mentions?: { parse: never[] };
};

export function buildPayload(input: MessageInput): DiscordPayload {
  const payload: DiscordPayload = {};
  if (input.content.trim()) payload.content = input.content;
  if (input.username.trim()) payload.username = input.username.trim();
  if (input.avatarURL.trim()) payload.avatar_url = input.avatarURL.trim();
  if (input.threadName.trim()) payload.thread_name = input.threadName.trim();
  if (hasEmbed(input)) {
    payload.embeds = [{
      ...(input.embedTitle.trim() && { title: input.embedTitle.trim() }),
      ...(input.embedDescription.trim() && { description: input.embedDescription }),
      ...(input.embedURL.trim() && { url: input.embedURL.trim() }),
      color: colorValue(input.embedColor),
    }];
  }
  if (input.blockMentions) payload.allowed_mentions = { parse: [] };
  return payload;
}

function hasEmbed(input: MessageInput) {
  return input.includeEmbed && Boolean(input.embedTitle.trim() || input.embedDescription.trim());
}

function colorValue(hex: string) {
  const value = Number.parseInt(hex.replace(/^#/, ""), 16);
  return Number.isFinite(value) ? value : 0x5865f2;
}

// Discord counts Unicode characters, not UTF-16 code units.
export function length(value: string) {
  return [...value].length;
}

function isWebURL(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

// Catches what Discord would reject, so the visitor sees the reason before a round trip.
export function messageProblems(input: MessageInput): string[] {
  const problems: string[] = [];
  if (!input.content.trim() && !hasEmbed(input)) problems.push("Write a message or add an embed with a title or description. Discord rejects empty messages.");
  if (length(input.content) > limits.content) problems.push(`The message is ${length(input.content)} characters. Discord allows ${limits.content}; longer text belongs in an embed description.`);
  const username = input.username.trim();
  if (length(username) > limits.username) problems.push(`The username is ${length(username)} characters. Discord allows ${limits.username}.`);
  if (/discord|clyde/i.test(username)) problems.push("Discord rejects webhook usernames that contain \"discord\" or \"clyde\".");
  if (input.avatarURL.trim() && !isWebURL(input.avatarURL.trim())) problems.push("The avatar URL must be an http or https link to an image.");
  if (input.threadId.trim() && !/^\d{17,20}$/.test(input.threadId.trim())) problems.push("A thread ID is a number of 17 to 20 digits. Right-click the thread with Developer Mode on and choose Copy Thread ID.");
  if (input.threadId.trim() && input.threadName.trim()) problems.push("Use a thread ID to post in an existing thread, or a thread name to start a forum post, not both.");
  if (length(input.threadName.trim()) > limits.threadName) problems.push(`The thread name is ${length(input.threadName.trim())} characters. Discord allows ${limits.threadName}.`);
  if (hasEmbed(input)) {
    if (length(input.embedTitle.trim()) > limits.embedTitle) problems.push(`The embed title is ${length(input.embedTitle.trim())} characters. Discord allows ${limits.embedTitle}.`);
    if (length(input.embedDescription) > limits.embedDescription) problems.push(`The embed description is ${length(input.embedDescription)} characters. Discord allows ${limits.embedDescription}.`);
    if (input.embedURL.trim() && !isWebURL(input.embedURL.trim())) problems.push("The embed link must be an http or https URL.");
  }
  return problems;
}

function shellQuote(value: string) {
  return "'" + value.replaceAll("'", "'\\''") + "'";
}

export function curlCommand(endpoint: string, payload: DiscordPayload) {
  return [
    `curl -X POST ${shellQuote(endpoint)}`,
    `  -H 'Content-Type: application/json'`,
    `  -d ${shellQuote(JSON.stringify(payload))}`,
  ].join(" \\\n");
}

export type RateLimit = { remaining: string; limit: string; resetAfter: string; bucket: string };

export type Outcome = {
  tone: "success" | "danger" | "warning";
  title: string;
  detail: string;
  status: number;
  fieldErrors: string[];
  messageId?: string;
  channelId?: string;
  webhookName?: string;
  body: string;
};

type DiscordError = { code?: number; message?: string; errors?: unknown; retry_after?: number; global?: boolean };

// Discord nests 50035 errors by field path: { embeds: { 0: { title: { _errors: [...] } } } }.
export function flattenFieldErrors(errors: unknown, path: string[] = []): string[] {
  if (!errors || typeof errors !== "object") return [];
  const result: string[] = [];
  for (const [key, value] of Object.entries(errors)) {
    if (key === "_errors" && Array.isArray(value)) {
      for (const error of value) {
        const message = typeof error?.message === "string" ? error.message : "Invalid value.";
        result.push(path.length > 0 ? `${path.join(".")}: ${message}` : message);
      }
    } else {
      result.push(...flattenFieldErrors(value, [...path, key]));
    }
  }
  return result;
}

function parseJSON(body: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(body);
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

const errorCodes: Record<number, { title: string; detail: string }> = {
  10015: {
    title: "Unknown webhook",
    detail: "Discord has no webhook with this ID. It was deleted, or the URL was copied incompletely. Create a new one in Server Settings → Integrations → Webhooks.",
  },
  50027: {
    title: "Invalid webhook token",
    detail: "The ID exists, but the token after it is wrong. The token changes if someone regenerates the webhook URL, so copy the current URL again.",
  },
  50006: {
    title: "Empty message",
    detail: "Discord needs message text, an embed, a file, or a poll. Whitespace alone doesn't count.",
  },
  50035: {
    title: "Invalid form body",
    detail: "Discord rejected one or more fields. Each one is listed below with Discord's reason.",
  },
  40005: {
    title: "Request too large",
    detail: "The request is over Discord's size limit. Shorten the message or embed.",
  },
  220001: {
    title: "Forum channels need a thread",
    detail: "This webhook posts to a forum channel, so every message has to start a post or join one. Set a thread name to start a post, or a thread ID to reply in an existing one.",
  },
  220002: {
    title: "Thread name and thread ID together",
    detail: "A forum message either starts a post (thread name) or replies in one (thread ID). Remove one of them.",
  },
  220003: {
    title: "Thread names only work in forum channels",
    detail: "Webhooks can only create threads in forum channels. Remove the thread name, or use a thread ID to post into an existing thread.",
  },
};

export function explainResponse(kind: "send" | "check" | "delete", status: number, body: string): Outcome {
  const json = parseJSON(body);
  const base = { status, body, fieldErrors: [] as string[] };

  if (status >= 200 && status < 300) {
    if (kind === "check") {
      const name = typeof json?.name === "string" ? json.name : undefined;
      const channelId = typeof json?.channel_id === "string" ? json.channel_id : undefined;
      return {
        ...base,
        tone: "success",
        title: "The webhook URL works",
        detail: `Discord recognizes this webhook${name ? ` (${name})` : ""}. Checking doesn't post anything; send a test message to see it in the channel.`,
        webhookName: name,
        channelId,
      };
    }
    if (kind === "delete") {
      return { ...base, tone: "success", title: "Test message deleted", detail: "Discord removed the message from the channel." };
    }
    const messageId = typeof json?.id === "string" ? json.id : undefined;
    const channelId = typeof json?.channel_id === "string" ? json.channel_id : undefined;
    return {
      ...base,
      tone: "success",
      title: "Message sent",
      detail: "Discord accepted the message and posted it to the webhook's channel. Without ?wait=true, Discord answers 204 No Content instead of returning the message.",
      messageId,
      channelId,
    };
  }

  const error = (json ?? {}) as DiscordError;
  if (status === 429) {
    const seconds = typeof error.retry_after === "number" ? error.retry_after : undefined;
    return {
      ...base,
      tone: "warning",
      title: error.global ? "Rate limited across Discord" : "Rate limited",
      detail: `Discord allows about 5 requests every 2 seconds per webhook and 30 messages a minute per channel.${seconds !== undefined ? ` Retry in ${seconds < 1 ? "under a second" : `${Math.ceil(seconds)} seconds`}.` : ""} Clients should wait for the Retry-After time instead of retrying immediately.`,
    };
  }

  const known = typeof error.code === "number" ? errorCodes[error.code] : undefined;
  const fieldErrors = flattenFieldErrors(error.errors);
  if (known) return { ...base, tone: "danger", title: known.title, detail: known.detail, fieldErrors };

  const fallback: Record<number, string> = {
    400: "Discord couldn't accept the request body. Its reason is in the response below.",
    401: "Discord didn't accept the token. Copy the webhook URL again.",
    403: "Discord refused the request. The webhook may lack permission to post in this channel or thread.",
    404: kind === "delete" ? "The message is already gone, or it wasn't sent by this webhook." : "Discord couldn't find this webhook or thread.",
  };
  return {
    ...base,
    tone: "danger",
    title: error.message ? `Discord returned ${status}: ${error.message}` : `Discord returned ${status}`,
    detail: fallback[status] ?? (status >= 500 ? "Discord had a server error. Try again in a moment." : "The response below has Discord's details."),
    fieldErrors,
  };
}

export function readRateLimit(headers: Headers): RateLimit | null {
  const remaining = headers.get("x-ratelimit-remaining");
  if (remaining === null) return null;
  return {
    remaining,
    limit: headers.get("x-ratelimit-limit") ?? "",
    resetAfter: headers.get("x-ratelimit-reset-after") ?? "",
    bucket: headers.get("x-ratelimit-bucket") ?? "",
  };
}
