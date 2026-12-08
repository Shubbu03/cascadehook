import { describe, expect, it } from "bun:test";
import { buildPayload, curlCommand, emptyMessage, explainResponse, flattenFieldErrors, messageProblems, parseWebhookURL, readRateLimit, webhookEndpoint } from "./webhook";

const id = "123456789012345678";
const token = "AbC-def_ghiJKLmnopQRSTuvwxyz0123456789";

describe("parseWebhookURL", () => {
  it("accepts discord.com, discordapp.com, and versioned or client-channel URLs", () => {
    for (const url of [
      `https://discord.com/api/webhooks/${id}/${token}`,
      `https://discordapp.com/api/webhooks/${id}/${token}/`,
      `https://canary.discord.com/api/v10/webhooks/${id}/${token}`,
      ` https://ptb.discord.com/api/webhooks/${id}/${token} `,
    ]) {
      const result = parseWebhookURL(url);
      expect(result).toEqual({ ok: true, webhook: { id, token, threadId: "", removedSuffix: "" } });
    }
  });

  it("keeps thread_id and notes a Slack or GitHub compatibility suffix", () => {
    const result = parseWebhookURL(`https://discord.com/api/webhooks/${id}/${token}/github?thread_id=987654321098765432`);
    expect(result).toEqual({ ok: true, webhook: { id, token, threadId: "987654321098765432", removedSuffix: "github" } });
  });

  it("rejects other hosts, missing tokens, and non-URLs", () => {
    expect(parseWebhookURL("").ok).toBe(false);
    expect(parseWebhookURL("discord webhook").ok).toBe(false);
    expect(parseWebhookURL(`https://example.com/api/webhooks/${id}/${token}`).ok).toBe(false);
    expect(parseWebhookURL(`https://discord.com/api/webhooks/${id}`).ok).toBe(false);
    expect(parseWebhookURL(`https://discord.com.evil.test/api/webhooks/${id}/${token}`).ok).toBe(false);
  });
});

describe("webhookEndpoint", () => {
  const webhook = { id, token, threadId: "", removedSuffix: "" };

  it("always targets discord.com with API v10", () => {
    expect(webhookEndpoint(webhook)).toBe(`https://discord.com/api/v10/webhooks/${id}/${token}`);
  });

  it("adds wait, thread_id, and message paths", () => {
    expect(webhookEndpoint(webhook, { wait: true, threadId: "987654321098765432" })).toBe(`https://discord.com/api/v10/webhooks/${id}/${token}?wait=true&thread_id=987654321098765432`);
    expect(webhookEndpoint(webhook, { messageId: "111111111111111111" })).toBe(`https://discord.com/api/v10/webhooks/${id}/${token}/messages/111111111111111111`);
  });
});

describe("buildPayload", () => {
  it("omits empty fields and blocks mentions by default", () => {
    expect(buildPayload({ ...emptyMessage, content: "hi" })).toEqual({ content: "hi", allowed_mentions: { parse: [] } });
  });

  it("adds an embed only when it has a title or description", () => {
    expect(buildPayload({ ...emptyMessage, content: "hi", includeEmbed: true }).embeds).toBeUndefined();
    const payload = buildPayload({ ...emptyMessage, includeEmbed: true, embedTitle: " Deploy ", embedColor: "#57f287", blockMentions: false });
    expect(payload).toEqual({ embeds: [{ title: "Deploy", color: 0x57f287 }] });
  });
});

describe("messageProblems", () => {
  it("flags empty messages", () => {
    expect(messageProblems({ ...emptyMessage, content: "   " })).toHaveLength(1);
  });

  it("counts characters, not UTF-16 units", () => {
    expect(messageProblems({ ...emptyMessage, content: "😀".repeat(2000) })).toEqual([]);
    expect(messageProblems({ ...emptyMessage, content: "a".repeat(2001) })).toHaveLength(1);
  });

  it("flags reserved usernames, bad URLs, and conflicting thread options", () => {
    const problems = messageProblems({ ...emptyMessage, content: "hi", username: "Discord Bot", avatarURL: "ftp://x", threadId: "987654321098765432", threadName: "New post" });
    expect(problems).toHaveLength(3);
  });
});

describe("explainResponse", () => {
  it("reads the message ID from a wait=true response", () => {
    const outcome = explainResponse("send", 200, JSON.stringify({ id: "111111111111111111", channel_id: "222222222222222222" }));
    expect(outcome.tone).toBe("success");
    expect(outcome.messageId).toBe("111111111111111111");
  });

  it("explains known Discord error codes", () => {
    expect(explainResponse("send", 404, '{"message": "Unknown Webhook", "code": 10015}').title).toBe("Unknown webhook");
    expect(explainResponse("send", 401, '{"message": "Invalid Webhook Token", "code": 50027}').title).toBe("Invalid webhook token");
  });

  it("lists nested field errors", () => {
    const body = JSON.stringify({ code: 50035, message: "Invalid Form Body", errors: { embeds: { 0: { title: { _errors: [{ code: "BASE_TYPE_MAX_LENGTH", message: "Must be 256 or fewer in length." }] } } } } });
    expect(explainResponse("send", 400, body).fieldErrors).toEqual(["embeds.0.title: Must be 256 or fewer in length."]);
  });

  it("reports retry_after on 429", () => {
    const outcome = explainResponse("send", 429, '{"message": "You are being rate limited.", "retry_after": 1.4, "global": false}');
    expect(outcome.tone).toBe("warning");
    expect(outcome.detail).toContain("2 seconds.");
  });

  it("falls back for unknown errors and non-JSON bodies", () => {
    expect(explainResponse("send", 502, "<html>").detail).toContain("server error");
  });
});

describe("helpers", () => {
  it("flattens top-level errors without a path", () => {
    expect(flattenFieldErrors({ _errors: [{ message: "Bad" }] })).toEqual(["Bad"]);
  });

  it("quotes single quotes in curl commands", () => {
    expect(curlCommand("https://discord.com/x", { content: "it's" })).toContain(`'{"content":"it'\\''s"}'`);
  });

  it("reads rate limit headers when present", () => {
    expect(readRateLimit(new Headers())).toBeNull();
    expect(readRateLimit(new Headers({ "x-ratelimit-remaining": "4", "x-ratelimit-limit": "5", "x-ratelimit-reset-after": "1" }))).toEqual({ remaining: "4", limit: "5", resetAfter: "1", bucket: "" });
  });
});
