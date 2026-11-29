import { describe, expect, it } from "bun:test";
import { isExpiredTestEndpoint, isTestEndpoint, testEventType } from "./identity";

const base = "https://in.cascadehook.com";

describe("isTestEndpoint", () => {
  it("matches an inbox URL subscribed only to the test event", () => {
    expect(isTestEndpoint({ url: base + "/abcdefghijklmnopqrstuvwxyz", event_types: [testEventType] }, base)).toBe(true);
  });

  it("treats other endpoints as the user's own receivers", () => {
    expect(isTestEndpoint({ url: base + "/abc", event_types: [testEventType, "invoice.paid"] }, base)).toBe(false);
    expect(isTestEndpoint({ url: base + "/abc", event_types: ["invoice.paid"] }, base)).toBe(false);
    expect(isTestEndpoint({ url: "https://api.example.com/hooks", event_types: [testEventType] }, base)).toBe(false);
    expect(isTestEndpoint({ url: "https://in.cascadehook.com.evil.example/abc", event_types: [testEventType] }, base)).toBe(false);
  });

  it("matches nothing when the tester isn't configured", () => {
    expect(isTestEndpoint({ url: base + "/abc", event_types: [testEventType] }, undefined)).toBe(false);
  });
});

describe("isExpiredTestEndpoint", () => {
  const created = "2026-11-28T10:00:00Z";
  const endpoint = { url: base + "/abc", event_types: [testEventType], created_at: created };
  const hours = (count: number) => Date.parse(created) + count * 60 * 60 * 1000;

  it("expires a test endpoint with its 24-hour inbox", () => {
    expect(isExpiredTestEndpoint(endpoint, hours(23), base)).toBe(false);
    expect(isExpiredTestEndpoint(endpoint, hours(24), base)).toBe(true);
  });

  it("never expires the user's own receivers", () => {
    expect(isExpiredTestEndpoint({ ...endpoint, event_types: ["invoice.paid"] }, hours(48), base)).toBe(false);
  });
});
