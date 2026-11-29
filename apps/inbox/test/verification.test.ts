import { describe, expect, it } from "vitest";
import { call, connect, createInbox, origin, send } from "./helpers";

const key = crypto.getRandomValues(new Uint8Array(32));
const secret = "whsec_" + btoa(String.fromCharCode(...key));

async function mac(message: string, signingKey = key) {
  const imported = await crypto.subtle.importKey("raw", signingKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", imported, new TextEncoder().encode(message)))));
}

function putSecret(inboxId: string, token: string, body: unknown) {
  return call(`/_api/inboxes/${inboxId}/signing-secret`, {
    method: "PUT",
    headers: { Origin: origin, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function challenge(inboxId: string, options: { signingKey?: Uint8Array<ArrayBuffer>; timestamp?: number; type?: string } = {}) {
  const id = crypto.randomUUID();
  const timestamp = String(options.timestamp ?? Math.floor(Date.now() / 1000));
  const body = JSON.stringify({ type: options.type ?? "endpoint.verification", data: { endpoint_id: crypto.randomUUID(), challenge: "abc123" } });
  const signature = await mac(`${id}.${timestamp}.${body}`, options.signingKey);
  const response = await send(inboxId, {
    body,
    headers: { "Content-Type": "application/json", "Webhook-Id": id, "Webhook-Timestamp": timestamp, "Webhook-Signature": `v1,${signature}` },
  });
  return { id, response };
}

describe("ownership challenges for test endpoints", () => {
  it("answers a signed challenge with the proof once a secret is set", async () => {
    const inbox = await createInbox();
    expect((await putSecret(inbox.inboxId, inbox.token, { signing_secret: secret })).status).toBe(204);
    const { id, response } = await challenge(inbox.inboxId);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(await response.json()).toEqual({ proof: await mac(`cascadehook.verify.v1.${id}.abc123`) });
  });

  it("still records the challenge for the viewer", async () => {
    const inbox = await createInbox();
    await putSecret(inbox.inboxId, inbox.token, { signing_secret: secret });
    await challenge(inbox.inboxId);
    const viewer = await connect(inbox.inboxId, inbox.token);
    const messages = await viewer.next(2);
    expect(messages[1]).toMatchObject({ type: "request", request: { method: "POST" } });
  });

  it("gives the normal response without a secret, a valid signature, or a fresh timestamp", async () => {
    const inbox = await createInbox();
    expect(await (await challenge(inbox.inboxId)).response.text()).toBe("OK");
    await putSecret(inbox.inboxId, inbox.token, { signing_secret: secret });
    const other = crypto.getRandomValues(new Uint8Array(32));
    expect(await (await challenge(inbox.inboxId, { signingKey: other })).response.text()).toBe("OK");
    expect(await (await challenge(inbox.inboxId, { timestamp: Math.floor(Date.now() / 1000) - 600 })).response.text()).toBe("OK");
    expect(await (await challenge(inbox.inboxId, { type: "invoice.paid" })).response.text()).toBe("OK");
    expect(await (await send(inbox.inboxId, { body: "{}" })).text()).toBe("OK");
  });

  it("requires the inbox token and a well-formed secret", async () => {
    const inbox = await createInbox();
    const other = await createInbox();
    expect((await putSecret(inbox.inboxId, other.token, { signing_secret: secret })).status).toBe(404);
    expect((await putSecret(inbox.inboxId, inbox.token, { signing_secret: "whsec_short" })).status).toBe(422);
    expect((await putSecret(inbox.inboxId, inbox.token, { secret })).status).toBe(422);
    const preflight = await call(`/_api/inboxes/${inbox.inboxId}/signing-secret`, { method: "OPTIONS", headers: { Origin: origin } });
    expect(preflight.headers.get("access-control-allow-methods")).toContain("PUT");
  });
});
